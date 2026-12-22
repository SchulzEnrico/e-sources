# A452 – Übergabe E-Sources (ES-zen als eigene App am Mac)

Stand: 22.12.2026 · Chat A452 · Nächster Chat: **A453 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A453 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehre 342) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (3320 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A452 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282). Prüfprofil im eingebauten Browser löschen: Menü › „Profil und Grunddaten“ › „Dieses Profil löschen …“ › „Endgültig löschen“, danach den Speicher ansehen; Ansicht dunkel.

## Auftrag A453
1. **Rückmeldungen von Enrico zuerst**, vor allem: Hat ES-zen jetzt ein eigenes Symbol im Dock? Launcher, Training.
2. **A452 online prüfen:** `https://schulzenrico.github.io/e-sources/site.webmanifest` im eingebauten Browser: `scope` und `start_url` `./index.html`, `id` `/e-sources/`. E-Sources unter `/e-sources/index.html` öffnen: Desk da, keine Fehler. Ob es „ES-zen.app“ gibt: `device_list_dir` auf `~/Applications/Chrome Apps.localized` (zeigt nur Namen, das genügt).
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A453, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A452
- **Online-Lauf zu `8bd05bb` (A451):** build „success“ 04:31:16 UTC, deploy „success“ 04:31:33 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **A451 online** (Prüfprofil „Prüfung A452“, 390 px dunkel, gelöscht, vom Profil nichts im Speicher übrig): angehalten bei 01:19, nach dem Neuladen 01:19, „Weiter“ ohne die Pause, wieder angehalten 01:27, „Fertig“ → Dauer 1 Minute. Launcher › „+ Source anlegen“: Kategorie mit „＋ Neue Kategorie …“, Tags, Notiz, „Öffnen“ auf „Außerhalb“; abgebrochen, nichts gespeichert.
- **Nicht geprüft:** Installieren am echten Mac von Enrico, iPhone, Safari.

## Gebaut in A452
- **ES-zen als eigene App am Mac (Enrico 05:39 „kein Z App Symbol“):** Auf dem Mac gab es nur „E-Sources.app“; ES-zen lief in deren Fenster. Ursache: Der `scope` von E-Sources (`/e-sources/`) umfasste ES-zen, Chrome bot es deshalb nicht zum Installieren an. `web/public/site.webmanifest`: `scope` und `start_url` jetzt `./index.html`, `id` bleibt `/e-sources/` (dieselbe App).
- **Nachgestellt in echtem Chrome** (Container, Fassung 159): alt – mit installiertem E-Sources kein Angebot; neu – Angebot da. Ein schon installiertes E-Sources übernahm die Änderung beim nächsten Öffnen von selbst, die Daten blieben. Mit der gebauten Fassung beide Apps installiert und gestartet.
- Test `src/workspace/a452.test.ts` (3), Handbuch, Lastenheft F-282, Lehre 342. Ganzer Lauf 3320 grün, Typprüfung und Bau beider Apps sauber.

## Für Enrico (nach cpo, wenn der Lauf fertig ist – ihm immer nur den nächsten Schritt nennen)
1. App E-Sources ganz beenden und wieder öffnen.
2. ES-zen in einem normalen Chrome-Tab öffnen (nicht im Fenster von E-Sources).
3. Menü ⋮ › „Streamen, speichern und teilen“ › „Seite als App installieren …“. Danach steht das Z im Dock.
- Fehlt der Punkt noch: E-Sources noch einmal beenden und öffnen. **Nie** E-Sources entfernen und dabei die Daten löschen lassen – das träfe beide Apps.

„Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Frage gestellt, noch ohne Antwort:** Räder auch in langen Fenstern (Ziele, Körperwerte, Energie) sperren? Vorschlag: ja, in kurzen Eintragsfenstern nein (`guard` genügt).
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): Enrico fragte 05:39, was das ist; erklärt (fünf nachgetragene Einnahmen). Ob er sie geladen hat, ist offen – nicht noch einmal erinnern, er weiß jetzt Bescheid.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- **E-Sources:** Stakeholder (−108 px) und Risiken (−257 px) rollen bei 1440 px weiter seitlich – nicht gebaut.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A452, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A451, dazu:
- **Installieren prüfen:** Playwright mit `/usr/bin/google-chrome` unter `xvfb-run`, `--bypass-app-banner-engagement-checks`; CDP `PWA.install` und `PWA.launch`, `Page.getAppId`; Angebot über `beforeinstallprompt`.
- **Tests im Container:** Repo klonen, `npm ci`, geänderte Dateien darüberlegen, `npx vitest run` (rund 3 Minuten).

## Lehren
- **342:** „Installiert“ prüft man am Symbol im Dock und am Namen im Fenstertitel, nicht am Menüpunkt – und das Installieren mit einer schon installierten Nachbar-App.
