# V338 – Übergabe E-Sources

Stand: 07.12.2026 · Chat V338 · Nächster Chat: **V339 E-Sources**

## Startanweisung für den neuen Chat

> Das ist Chat **V339 E-Sources**. Lies diese Übergabedatei, dann `V337_…` (Werkzeuge, Lehren 83–85) und `V336_…` bis `V328_…` wie dort beschrieben (alles gilt weiter, außer Lehre 68 und dem **Einfrieren per Kennung** – das ist ausgebaut). **Docs prüfen** wie V328 (**41 Docs**: die 40 wie V337 plus **P-03 V337** `be36707a-b682-4b0c-b41d-899a7d77c5e6` – entschieden 07.12. 20:05, Option B, Q1–Q7). Doc V272 (`a1559ad3-…`, Knoten `6b68f17f-6a96`): **223 Punkte, rev 158**. **Leitfaden** `f03b3b55-…` Inhalt `496a25f0-2d45` **rev 15**. **Folien** `d8fd40da-6923-4e95-b779-aa82e9d11a87` Version `1796671590-5e0a` (Folien 8–11 mit neuen Fotos) – Kommentare mit `read_comments`.
>
> **Zuerst Baulauf prüfen** (Lehre 71/83, wie V337: Tab mit `https://api.github.com/rate_limit`, dann `t.page.goto(runs)` + `innerText` + `JSON.parse`). Lauf zum V338-Commit (379 erwartet) muss `completed/success` sein **und** im Job „build“ der Schritt **„Präsentation (eigene Kopie)“** `success` (er hat `continue-on-error`). Erstmals gebaut wird jetzt `npx vite build praesentation` (Wurzel = `web/praesentation`, eigener `vite.config.ts`) – das ließ sich vorab **nicht** ausprobieren (kein Vite für Linux hier). Scheitert er: Annotations (Lehre 79) und Job-Log lesen, `web/praesentation.sh` bzw. `web/praesentation/vite.config.ts` reparieren. Dann im eingebauten Browser `https://schulzenrico.github.io/e-sources/praesentation/` öffnen: nur „Kundenfeedback im CRM“, gelbe Leiste, Schrift größer; „Vergleichen“ bei T1 → Liste bleibt stehen, „1. ↑ 4“ an alter Stelle, nach „Fertig“ oben.
>
> **Dann Briefkasten** (`lage.pruef`): online App „V338“, **223 von 223**. Stand 19:16 UTC (App V338) kam von localhost – online sind V337/V338 noch unbestätigt.
>
> **HAUPTAUFGABE V339 – Präsentation 18.12., Enrico übt ab Do 10.12. auf /praesentation/:**
> 1. Enricos Befunde aus den Übungen (Briefkasten, Kommentar, „@Claude“, Doc V272 Spalte „Befund“ zu **218–223**, Kommentare an Folien und Leitfaden) – **Anpassungen nur in `web/praesentation/`** (ein cpo genügt), jede Abweichung vom Stand V337 in `web/praesentation/LIESMICH.md` eintragen. Letzter Stand So 14.12., danach nur auf Zuruf.
> 2. **Offene Frage an Enrico:** Den Fix „Liste bleibt während Vergleichen stehen“ auch in die App (`web/src/components/CrmView.tsx`) übertragen? (P-03: Fehler wandern nur auf Zuruf.)
> 3. Di 08.12.: Uhrzeit und Beamer-Anschluss (P1) → Doc P-01 Frage P1 und Folie 1.
> 4. Bei Änderungen an der Kopie: Ersatzfotos neu (Werkzeug unten), Folien 8–11 und Leitfaden mitziehen.
>
> **Auch offen – F-278 Bauplan 5:** Zusammenführen mit zwei Geräten online prüfen (Punkt 217); Prüfpunkte 212–217 online bestätigen; Tagesboard Di 08.12.; Test-Browser aufräumen (nur wenn Zeit).
>
> **Werkzeuge:** wie V330–V337 (`tp.js` frisch kopieren; nach Änderungen `node $HOME/tp.js` neu). Liste jetzt **182** Dateien: erste Hälfte `head -91`, zweite `tail -n +92`. Prüfliste: neue Punkte hinter **223**. `v338.test.ts` prüft Länge **223** und APP_VERSION „V338“ – bei neuen Punkten/Version auf „≥“ stellen (wie `v337`). **Achtung `tp.js`:** ersetzt `import.meta.env` auch in Testtexten – einen solchen Text im Test zusammensetzen (`'import.meta' + '.env…'`). `gpm.test.ts` Z. 761 unverändert **244 / 248**. **Kopie typprüfen:** im Ordner `web` `timeout 170 npx tsc -p praesentation` (eigener `tsconfig.json`, erbt von `web`). **Ersatzfotos aus der Kopie:** `web/praesentation`, `web/public` und `node_modules/{react,react-dom,scheduler,@formulajs,pagedjs,jstat,bessel}` als tgz nach `Claude outputs/` packen, stagen, im Cloud-Arbeitsbereich mit `/opt/npm-tools/node_modules/esbuild` bündeln (Einstieg `praesentation/src/main.tsx`, `define` für `import.meta.env.*` inkl. `VITE_PRAES: "1"`, Loader `.woff/.woff2/.png/.svg` als dataurl, Plugin für `paged.polyfill…?url` **in `plugins` eintragen**), `python3 -m http.server`, Playwright (`/usr/bin/google-chrome`, de-DE, dunkel, 1280 × 720, Faktor 2). Bilder für Folien vorher nach `/mnt/user-data/outputs/` kopieren (`upload_asset` nimmt nur von dort).
>
> **Lehre 86:** Eine Kopie, die eine Ordnerebene tiefer liegt, bricht an jedem relativen Pfad, der aus `src` hinausführt (`../../node_modules/…`) – beim Abzweigen alle solchen Pfade suchen. **Lehre 87:** Fotografieren ist Prüfen: Wer beim Bildermachen Klick für Klick die Lage misst (Position vor/nach dem Klick), findet, was beim Vorführen unter der Maus wegspringt.

## Was in V338 geschah

1. **Lauf 378 grün** (V337, fca05be, 19:07 UTC); Schritt „Präsentationsfassung (eingefroren)“ lief wirklich; /praesentation/ zeigte nur die CRM-Sicht. Docs P-03, Leitfaden, Folien ohne Kommentare; V272 rev 153 ohne Befunde. Briefkasten 19:16 UTC von localhost (App V338, 223/223, keine offenen Einträge).
2. **Doc P-03 umgesetzt (Option B):** `web/praesentation/` = `src` + `index.html` vom Stand V337 (407 Dateien, ohne `*.test.ts`), eigener `vite.config.ts` (Basis `/e-sources/praesentation/`, `publicDir ../public`, `VITE_PRAES` fest, `outDir ../dist/praesentation`, Dev-Port 2911), `LIESMICH.md`, `tsconfig.json`. `praesentation.sh`: `VITE_PRAES=1 npx vite build praesentation` + Prüfung `dist/praesentation/index.html`. `praesentation.ref` gelöscht, `fetch-depth: 0` raus, Schritt heißt „Präsentation (eigene Kopie)“. `demoMode.ts` der App: nur Kommentar.
3. **Funde beim Fotografieren:** pagedjs-Pfad in der Kopie (Bau wäre gescheitert) → `../../../`; offenes Vergleichsfeld wanderte nach jedem Klick nach oben → in der Kopie bleibt die Reihenfolge während der Runde stehen, Fokus nach „Fertig“/Esc auf „Vergleichen“ (App noch nicht).
4. **12 Ersatzfotos neu** aus der Kopie (`docs/Arbeitspakete/P-01_Ersatzfotos/`), Folien 8–11 ersetzt (Notizen zu Folie 10/11 angepasst), **Leitfaden rev 15** (Liste bleibt stehen, „Fertig“ → T1 rückt hoch; Risiko-Zeile „Tour“ nur nach „Ganze Anwendung zeigen“).
5. Prüfpunkt 222 ohne „einfriert“ (alte Fassung in `PRUEF_ALT`), **Punkt 223** neu; Doc V272 rev 158; APP_VERSION V338; `v338.test.ts` (9), `v337` auf „≥“ und auf die Kopie umgestellt; Handbuch Kap. 9 + Änderungsverzeichnis; Lastenheft F-280 auf P-03 + „Gebaut V338“; Live-Projekt V338. **Tests 2171 grün, 0 rot (182 Dateien), `tsc` sauber (App und Kopie).**

## Prüfliste für Enrico

**223** Punkte. Neu: **223** (Präsentation als eigene Kopie – unabhängig von der App). 222 gilt weiter für /praesentation/.
