# A460 – Übergabe E-Sources (A459 online geprüft, aufgeklappte Leisten und Fokus behoben)

Stand: 22.12.2026 · Chat A460 · Nächster Chat: **A461 E-Sources** · ein Commit nach Enricos „cpo“

## Startanweisung für den neuen Chat
> Das ist Chat **A461 E-Sources**. **Möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regeln am Ende, Lehren 355–357) und Lastenheft F-228 und F-210 („A460“). **Online-Lauf zum letzten Commit prüfen (3379 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188, soll 0 sein). `curl https://api.github.com/repos/SchulzEnrico/e-sources/commits/<sha>/check-runs` **aus der VM** (`device_bash`; Zwischendatei nur unter `$HOME/w`, Lehre 308). In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ (unter `~/Desktop/privat/`) und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A460 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. **PIN und Kennwörter tippt Claude nie ein** (Lehre 282).

## Auftrag A461
1. **Rückmeldungen von Enrico zuerst** (Z in der Kopfleiste, Launcher, Training).
2. **A460 online prüfen** (`?test=slot`, 1440 px; vorher frisch laden, Lehre 357): Source Desk › „☰ 9“ an einem Portal: Leiste deckend und ganz zu sehen. Schmales Pad › „☰ 4“ › ⋮ › „Platz wählen …“: Leiste klappt zu, Fokus auf dem Reiter. „Vollbild“ aus der offenen Leiste und zurück. Neues Pad mit Enter anlegen: kein Tooltip über dem Pad-Kopf.
3. Danach aus „Offen“. Ohne neue Rückmeldung keine Arbeit erfinden. Am Ende: Übergabe A461, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A460
- **Online-Lauf zu `e908ff7` (A459):** build „success“ 08:25:27 UTC, deploy „success“ 08:25:58 UTC, **0 Anmerkungen**. „2 Aus ES-zen“ und Briefkasten leer.
- **Lageplan online** (`?test=slot`, 1440 px, dunkel, Tasten): Z › „Neuer Slot – Platz wählen …“ beginnt mit „Neuer Slot unter Recherche“, Enter legt an. Neues Pad und Pad versetzen im Source Desk und im Notes & Docs Desk: beginnt auf einem möglichen Platz, Enter übernimmt.
- **Tabellen online** (Beispielprojekt, 1440 px): Stakeholderanalyse und Chancen und Risiken rollen 0 px, Schrift 10,9 und 11,9 px. Text in „Ereignis“ bleibt nach Kapitelwechsel, „Felder“ › „Ereignis“ ab- und wieder angewählt, der Text ist noch da.
- **Bericht:** Der eingebaute Browser kann ihn nicht zeigen (er bietet ihn als Datei an). Deshalb im Container aus demselben Quellstand erzeugt: Seiten 11, 12 und 17 vollständig, nichts abgeschnitten.
- **A460** in der gebauten Fassung im Container (alt gegen neu): Pad versetzen mit Tasten und Maus, Ziehen, Vollbild an und aus, alle Leisten bei 390, 1024 und 1440 px, Portal-Leisten dunkel und hell. Keine Seitenfehler.
- **Nicht geprüft:** Safari, iPhone, iPad; Tabellen hell und auf Englisch.

## Gebaut in A460 (alles beim Online-Prüfen gefunden)
- **Aufgeklappte Portal-Leiste** war 16 px breit, ihre Knöpfe lagen ohne Untergrund über den Nachbarportalen: `.is-ovf-open` in `App.css` hebt jetzt `container-type` auf.
- **Leiste bleibt nicht mehr am alten Platz stehen**, wenn ihr Pad oder Portal wandert: `ovfMoved` (`workspace/escLayer.ts`), eingesetzt in `components/Overflow.tsx`. Der Fokus geht ohne Umweg mit (`backTo`).
- **Pad versetzen:** `movePadTo` setzt den Fokus auf den Reiter (`focusPadHead`), vorher auf den Kopf, der keinen annimmt.
- **Neues Pad mit Tasten:** `focusQuiet` (`components/Tooltip.tsx`) setzt den Fokus ohne Tooltip. Zurück mit Tab zeigt ihn wie immer.
- Handbuch, Lastenheft F-210, F-228, F-232, Lehren 355–357, `live_project.py A460 2026-12-22`, Tests `a460.test.ts` (8). Die Hilfe blieb unverändert.

## Prüfliste A460 für Enrico
Im Source Desk an einem Portal auf „☰ 9“ zeigen: Die Leiste ist ganz da und deckend. Ein Pad über ⋮ › „Platz wählen …“ versetzen: Nichts bleibt am alten Platz stehen. „Werte aus Health“, das Training und die PIN-Sperre prüft er selbst.

## Offen
- **Nachtrag-Datei vom 21.12.** („Nach dem Update laden“): erklärt, nicht noch einmal erinnern.
- Trainings, die schon ohne Dauer gespeichert sind, lassen sich von Hand ergänzen („Training ändern“ › Dauer).
- „So oft genommen“: der zweite Satz kommt aus `rateOf` und bleibt nach Doc A362, wie er ist.
- Räder in `AddsEdit`, `NutriCalc` und `DishSheet` sind nicht gesperrt (Eingabe selbst, kein Einstell-Fenster) – nur, wenn Enrico es meldet.
- Fragen an Enrico: Bericht zusätzlich mit „an … Tagen mehrmals“? Bericht je Arzt „seit dem letzten Termin“, Hersteller bei einmaligen Einträgen ohne Kachel, „Oft genutzt“ auf weiteren Seiten, eigene Produkte geräteweit – nur auf seinen Wunsch.
- Die Antwort zu „Kaffee mit Oatly“ gilt für alle Tage der Zeile. „Körperwerte einstellen“ und „Hinweise einstellen“ ohne „Änderungen übernehmen“: bleibt so.
- E12 Kurzbefehl mit Workouts am iPhone (Signieren nur am Mac, Lehre 190), Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A460, Gemeinschaftspool, Dashboard nach T1–T9.

## Werkzeuge
Wie A459, dazu:
- **Projekte im eingebauten Browser, ohne zu speichern:** `?test=slot`, Rad „Arbeitsweise“ auf „Projects“, „Beispiel ‚ColorGentlemen‘“. „Bericht“ dort nicht antippen, sonst kann am Mac ein Speichern-Dialog aufgehen.
- **Container:** `locale='de-DE'` setzen, sonst ist die Oberfläche englisch. Esc auf einem Pad-Reiter schließt das Pad (gewollt, mit „Rückgängig“).
- **CSS in Tests** mit `readFileSync('src/App.css')`; über `import.meta.glob` kommt es leer an.

## Lehren
- **355:** Was an einer gemerkten Stelle schwebt, muss merken, wenn sein Besitzer wandert; den Fokus im selben Schritt weitergeben.
- **356:** `max-content` an einem CSS-Container ergibt nur den Innenabstand.
- **357:** Direkt nach dem Hochladen zeigt der Browser noch die alte Seite; vor einem Befund frisch laden.
