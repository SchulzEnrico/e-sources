# A477 – Übergabe E-Sources (Probe bestanden, Grundgerüst der Desktop-App gebaut, Rahmen der Knopfleisten laufen durch)

Stand: 23.12.2026 · Chat A477 · Nächster Chat: **A478 E-Sources** · **zwei Repos** nach Enricos „cpo“: E-Sources und Portfolio

## Startanweisung für den neuen Chat
> Das ist Chat **A478 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann Lastenheft **F-80** und `desktop/LIESMICH.md`, danach `web/es-zen/LIESMICH.md` (Lehren 399–411). **Online-Lauf zum letzten Commit prüfen (3475 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (soll 0 sein): `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308; rund 4 Minuten). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A477 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). **Git in der VM nur lesend** (`GIT_OPTIONAL_LOCKS=0`, Lehre 392).

## Auftrag A478
1. **Rückmeldungen von Enrico zuerst.**
2. **Grundgerüst am Mac prüfen:** `desktop/protokoll/bau.jsonl` lesen (`fertig` oder `Abbruch: …`). Danach mit Enrico der Start ohne Internet (Prüfliste unten).
3. **A477 online prüfen** (frisch laden, Lehre 357): `https://schulzenrico.github.io/e-sources/sw.js` ist da; im Browser ist für E-Sources **kein** Dienst eingerichtet (nur ES-zen hat einen eigenen). Menü zeigt „Version A477“. Knopfleisten in Kopfleiste, Pad, ES-zen und Portfolio: Rahmen ohne Sprung an der Naht.
4. **Schritt 3 der Desktop-App (Portale)**, sobald die App am Mac ohne Internet startet: fremde Seiten je als eigener kleiner Browser im Portal (F-80, Entscheidungen 2, 10 und 11). Vorlage sind die Regeln für fremde Seiten in `desktop/app/main.js` und `neueSeite()` in `desktop/app/probe.js`, Lehren 400–403. Der Baustein steht nur an einer Stelle im Code.
5. Am Ende: `python3 tools/live_project.py A478 <Datum>`, Übergabe A478, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Ergebnis der Probe (Schritt 1, Enrico am Mac, 23.12.2026)
- **GitHub:** 06:24 angemeldet, 06:26 beendet und neu geöffnet, Anmeldung **erhalten geblieben** (Protokoll und Bild).
- **Google:** Anmeldung hat **geklappt**, entgegen der Annahme. Ob sie einen Neustart übersteht, ist nicht geprüft.
- Prüfliste mit der echten Maus über die Portale ziehen: nicht geprüft.

## Geändert in A477
- **Knopfleisten (Enrico 06:18, mit Bild aus ES-zen):** Der Lichtverlauf im Rahmen begann bei jedem Knopf neu. Jetzt trägt die Leiste Fläche, Rahmen und Schatten. ES-zen (`.kbar` in `zen.css`), E-Sources (Block „A477“ am Ende von `App.css`: Glocke/Zahnrad, „Gleich verteilen“ mit View-Rad, „⋮“ mit Vollbild im Pad; die Leisten im Portal waren schon richtig), Portfolio (`.bar-apps`, `style.css?v=20261223b`). Retro-Designs mitgezogen.
- **Desktop-App, Schritt 2:** neu `desktop/e-sources/`, `desktop/E-Sources bauen und öffnen.command`, `desktop/pruefen/app.mjs`, `web/src/workspace/desktop.ts`; Dienst `sw.js` in `web/vite.config.ts`; Zeile im Zahnrad-Menü (deutsch und englisch).
- `a477.test.ts` (7 Tests), Lastenheft F-80 und F-219, Lehren 408–411, Handbuch Kapitel 2 und 11, README, `desktop/LIESMICH.md`.

## Geprüft in A477
- **Online-Lauf zu `58aac1b` (A476):** build „success“ 05:14:13 UTC, deploy „success“ 05:14:31 UTC, 0 Anmerkungen. „2 Aus ES-zen“ und Briefkasten leer.
- **A476 online** im eingebauten Browser, Design „Dunkel“: pausiertes Portal, Knopfleisten, Kopf von ES-zen (1440 und 390 px), Portfolio (1300 und 390 px), Version im Menü.
- **Knopfleisten** im Container, dreifach vergrößert, in allen 15 Designs von E-Sources, ES-zen hell und dunkel. Hover und Fokus nur am Zahnrad in „Dunkel“. ES-zen mit der Leiste aus zwei Knöpfen; die mit drei (Suche, Hilfe, Feedback, nur mit Profil) nutzt dieselbe Regel und ist nicht angesehen.
- **Desktop-App** im Container (Linux, nachgestellter Server), alle 21 Punkte: erster Start ohne Internet, Start und Neuladen ohne Internet, Daten erhalten, Störung 503, hängende Verbindung, neue Fassung, Fenster, Links, Rechte.
- 3475 Tests grün, Typprüfung ohne Fehler, beide Apps gebaut.
- **Nicht geprüft:** die App am Mac, das Bauen mit der neuen Startdatei, Diktieren in der App (die Spracherkennung von Chrome fehlt in Electron voraussichtlich), Ordner verbinden, Drucken, Safari, iPhone, iPad.

## Wichtig
- Die App hat einen **eigenen, leeren Speicher**. Enrico arbeitet bis Schritt 4 (Daten) im Browser weiter.
- Der Start ohne Internet geht erst, wenn A477 online ist und die App danach einmal mit Internet offen war.
- Ändert sich etwas in `desktop/e-sources/`: Fassung in `package.json` und `DESKTOP_VERSION` erhöhen, dann meldet es das Zahnrad-Menü.
- Die Anmeldungen aus der Probe (GitHub, Google) liegen im Speicher von „E-Sources Probe“, unverschlüsselt. Nach Schritt 3 mit Enrico klären, ob die Probe weg kann.

## Prüfliste A477 für Enrico
1. Nach dem cpo rund 5 Minuten warten, dann „E-Sources bauen und öffnen“ doppelklicken. E-Sources öffnet sich als App.
2. App mit Cmd+Q beenden, WLAN ausschalten, App öffnen: E-Sources ist da. WLAN wieder einschalten.
3. Knopfleisten in ES-zen, E-Sources und Portfolio ansehen.

## Offen
- Prüflisten A379–A476, P9 (76/75). Sonst wie in A467 unter „Offen“.
- In `~/Projects/_to_delete/` liegen `A477_es.tgz`, `A477_pf.tgz`, `A477_live.tgz` und die Dateien aus A476 (können weg).

## Werkzeuge
Wie A476, dazu:
- **App im Container prüfen:** in `web/` `npm ci` und `npx vite build`, in `desktop/` `npm ci` und `node node_modules/electron/install.js`, dann `LANGUAGE=de xvfb-run -a -s "-screen 0 1600x1000x24" node pruefen/app.mjs <Ordner>`.
