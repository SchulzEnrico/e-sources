# V336 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V336 · Nächster Chat: **V337 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V337 E-Sources**. Lies diese Übergabedatei, dann `V334_…` (Startanweisung, Lehren 77/78), `V333_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68). Eine V335-Datei gibt es nicht – das Wichtigste steht unten unter „V335“. **Docs prüfen** wie V328 (**39 Docs**: die 38 wie V334 plus **Leitfaden Präsentation V336** `f03b3b55-cdfc-485d-9799-5b0c5151c040`, Tab-Inhalt `496a25f0-2d45`, rev 8, https://claude.ai/artifact/WfZNLMGDd9o7HB7pRFNRqR – Ablauf Minute für Minute, Live-Teil Klick für Klick, Notfall, Fragen, Proben; Enrico hat darum gebeten: „Das musst du mir dann aber alles noch richtig erklären und mir zeigen wie ich das dann vortragen … muss“). Doc V272 (`a1559ad3-…`, Knoten `6b68f17f-6a96`): **221 Punkte, rev 149** (Punkt 221 drin). Doc P-01 V333 rev 30 unverändert. **Folien** (Slides-Artefakt `d8fd40da-6923-4e95-b779-aa82e9d11a87`, https://claude.ai/artifact/To6aG3ZX8zTPXiNBRvE8Yn, Version `1796668043-8a23`): Kommentare mit `read_comments` prüfen.
>
> **Zuerst Baulauf prüfen (Lehre 71)** – im eingebauten Browser `t = await browser.tabs.create("about:blank")` geht nicht (Browser zu); stattdessen einen Tab mit einer **kleinen** Seite öffnen (z. B. `https://api.github.com/rate_limit`) und dann `t.page.goto(<runs-Adresse>)` + `innerText` + `JSON.parse` – **nie** `tabs.create` mit der runs-Adresse (druckt die ganze Seite, ist in V336 passiert). Lauf zum V336-Commit muss `completed/success` sein (Lauf 377 erwartet). **Dann Briefkasten** (`lage.pruef`): online App „V336“, **221 von 221**. Der Stand 17:21 UTC (App V334) kam von localhost – online sind V334/V335 noch nicht bestätigt.
>
> **HAUPTAUFGABE V337 – Präsentation 18.12. weiter:**
> 1. Enricos Befunde zu **218–221** (online `https://schulzenrico.github.io/e-sources/?demo=crm`) und zu den Folien (jetzt **11**: 1–7 Vortrag, **8–11 „Ersatz 1–4“** als Anhang mit Bildschirmfotos des Live-Teils) – über Briefkasten, Kommentar, „@Claude“ oder Kommentare am Slides-Artefakt.
> 2. **Proben 15.–17.12.**; Uhrzeit und Beamer-Anschluss (P1) klärt Enrico am **Di 08.12.** – Ergebnis ins Doc P-01 (Frage P1) und ggf. Folie 1 (Uhrzeit).
> 3. Falls Zeit (Funktion vor Design): Video des Live-Teils (Bilder reichen als Notfall – nur wenn Enrico es will); die Statuszeile für Screenreader in der CRM-Sicht sagt noch „Cockpit: Feedback – alle deine Meldungen.“ (passt zur Sicht „Meldungen“, nicht zu „Kunden (CRM)“); Tour beim ersten Öffnen des Demo-Bereichs (frischer Browser zeigt die Cockpit-Tour über der CRM-Sicht – vor der Präsentation einmal im Demo-Tab wegklicken, sonst bei der Probe prüfen).
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online prüfen (Punkt 217); Prüfpunkte 212–217 online bestätigen lassen; Tagesboard Di 08.12.; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V330–V334 (`tp.js` frisch kopieren). Liste jetzt **180** Dateien: erste Hälfte `head -90`, zweite `tail -n +91`. Prüfliste: neue Punkte hinter **221**. `v336.test.ts` prüft `slice(220, 221)`, Länge **221** und APP_VERSION „V336“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v334`). `gpm.test.ts` Z. 761 unverändert **243 / 247**. **Neu – Bildschirmfotos als Dateien:** Der eingebaute Browser zeigt Bilder nur Claude. Für echte Bilddateien: `web/src` + `index.html` + `node_modules/{react,react-dom,scheduler,@formulajs,pagedjs,jstat,bessel}` als tgz nach `Claude outputs/` packen, mit `device_stage_files` holen, im Cloud-Arbeitsbereich mit `/opt/npm-tools/node_modules/esbuild` bündeln (define `import.meta.env.*`, `__BUILD_ID__`, Plugin für `?url`), mit `python3 -m http.server` ausliefern und mit Playwright (`/usr/bin/google-chrome`, `locale de-DE`, `color_scheme dark`, 1280 × 720, Faktor 2) fotografieren. Arbeitsordner im Cloud-Arbeitsbereich ist `/root/v336` (`~` = `/root`); er ist im nächsten Chat nicht mehr da.
>
> **Lehre 80:** Eine Bestätigung darf nie in dem Element stehen, das durch die Aktion verschwindet (Zurückmelden nahm die Zeile samt Meldung mit) – sie gehört an den nächsten bleibenden Ort, und der Fokus wandert mit. **Lehre 81:** Eine Wortliste, die zur Ladezeit überlagert wird, wirkt nur auf Gruppen, die **vor** dem Überlagern stehen – neue Textgruppen in `terms.ts` immer vor den NF-04-Block. **Lehre 82:** Durchspielen mit einem frischen Browser (Tour, hell/dunkel, Sprache) zeigt, was Zuschauer und Beamer sehen – vor einer Vorführung einmal so prüfen.

## V335 (kurzer Chat, ohne eigene Datei)

Lauf 375 (Commit 04e634c, V334-Arbeit mit versehentlich V333-Commit-Text) war rot: `v293.test.ts` – `.crm__kpi`, `.guest`, `.demobar` nutzten `background: var(--bg)` ohne Eintrag in der Retro-Liste (App.css). Behoben in d7dac55, Lauf 376 grün. `FeedbackQuick.tsx`: × oben links (F-259), `closex.test.ts` ergänzt. Folien als Slides-Artefakt angelegt (7 Folien nach A2). **Lehre 79:** „Lokal grün“ gilt nur, wenn alle Testdateien nach der letzten Änderung gelaufen sind; bei rotem Baulauf zeigt `https://api.github.com/repos/SchulzEnrico/e-sources/check-runs/<job-id>/annotations` Test und Meldung ohne Anmeldung.

## Was in V336 geschah

1. **Lauf 376 grün** (17:32 UTC). Docs alle 38 ohne neue Kommentare, V272 rev 145 unverändert, Folien ohne Kommentare. Briefkasten 17:21 UTC App V334 = localhost.
2. **Ersatzfotos:** Demo-Bereich im Cloud-Arbeitsbereich gebaut und in 1280 × 720 durchgespielt (Ausgangslage NPS +11 → Kundenansicht T1/3 → Dank → NPS 0 → Vergleich T1 → T1 ↑ 4 auf Rang 1 → Zurückmelden 3 → 2). 12 Bilder (2560 × 1440) in `docs/Arbeitspakete/P-01_Ersatzfotos/` (lokal, gitignore); 8 davon als **Folien 8–11** („Ersatz 1–4“, Abschnitt „Anhang“) im Deck, Sprechernotiz der Live-Folie verweist darauf.
3. **Funde dabei, allgemein gelöst:** `Crm.isOpenLoop` + `Crm.canReply` (eine Regel für Zurückmelden in CRM-Sicht und Karte, ohne „Bearbeitung“); Bestätigung „Zurückgemeldet.“ mit Rückgängig an der Überschrift „Offene Schleifen“, Fokus auf Rückgängig, danach auf der Überschrift (Lehre 80); `.demobar` über der Cockpit-Abdunklung (`z-index: 72`) – „Demo zurücksetzen“ war bei offenem Cockpit nicht klickbar; Einleitung im Cockpit „Feedback“ passend zur Sicht; `CRM_TEXT` vor das Überlagern verschoben und englisch in `terms.en.ts` (Lehre 81).
4. **Leitfaden-Doc** „Leitfaden Präsentation 18.12. – Kundenfeedback im CRM“ angelegt (auf Enricos Wunsch 19:32). Bei Änderungen an Folien oder Demo den Leitfaden mitziehen.
5. Prüfpunkt 221, Doc V272 rev 149, APP_VERSION V336, `v336.test.ts` (11), `v334` auf „≥“; Handbuch Kap. 9 + Änderungsverzeichnis (V335, V336), Lastenheft „Gebaut V336“, Live-Projekt V336 (247 F-Punkte: 197 fertig, 20 teilweise, 26 offen). **Tests 2152 grün, 0 rot (180 Dateien), `tsc` sauber.**

## Prüfliste für Enrico

**221** Punkte. Neu: **221** (Zurückmelden auch in der Karte, Bestätigung an der Überschrift, „Demo zurücksetzen“ bei offenem Cockpit).
