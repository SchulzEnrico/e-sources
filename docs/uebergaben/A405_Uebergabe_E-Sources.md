# A405 – Übergabe E-Sources (ES-zen: A404 online geprüft, Medikamenten-Farbe je Art, „Wofür“-Meldung am Ort)

Stand: 19.12.2026, abends · Chat A405 · Nächster Chat: **A406 E-Sources** · ein Commit (A405, nach Enricos „cpo“)

## Startanweisung für den neuen Chat
> Das ist Chat **A406 E-Sources**. **Enrico ist nicht die ganze Zeit dabei – möglichst selbstständig arbeiten**, nur fragen, wo es nicht anders geht. Zuerst diese Datei, dann `web/es-zen/LIESMICH.md` (Regel Medikamenten-Kacheln, Stand A405) und Lastenheft F-282. **Online-Lauf zum letzten Commit prüfen (2866 Tests) – grün und „deploy“ nicht „skipped“** (Lehre 194), dazu die Anmerkungen (Lehre 188); Läufe im eingebauten Browser unter github.com/SchulzEnrico/e-sources/actions. In „Heilen und Wachsen/ES-zen Austausch/2 Aus ES-zen“ und im Briefkasten (`docs/Briefkasten/an-Claude.json`, `offen`) nachsehen – Meldungen zuerst. Prüflisten A379–A405 und P9 (76/75) kommen von Enrico – nicht danach fragen. Gemeinschaftspool zurückgestellt (erst mit Server). Dashboard mit Erkenntnissen erst nach T1–T9. Schutzregeln aus Doc A362 gelten fest. Tests in der VM wie in „Werkzeuge“ (Übergabe A395; `$HOME/lx` ggf. neu anlegen; `live_project.py A<n> JJJJ-MM-TT`).

## Auftrag A406
1. **Fett-Ring – Antwort Enrico noch offen** (gefragt in A403, A404 und A405 um 20:2x): Soll **Fett** als Grenz-Ring auf „Essen“ (DGE-Richtwert etwa 30 % der Energie, „bis … g“ wie Salz)? Vorschlag Claude: Ja. Bei Ja: `fettStd` wie `khStd` in `model/soll.ts` (aus `sollOf(p, 'kcal')`, 9 kcal je g, `max: true`), `'fett'` in `SOLL_IDS`, `KINDS`, `NUT`, `RING_OF.naehr`, `SOLL_AT.essen`; Quelle am Bautag prüfen; Hilfe, Handbuch, Test. Zucker nicht.
2. **A405 online prüfen** (eingebauter Browser, Prüfprofil „Prüfung A406“, danach über Profil und Grunddaten › „Dieses Profil löschen …“ › „Endgültig löschen“; auch 390 px): zwei Kacheln gleicher Art haben dieselbe Randfarbe, eine andere Art eine andere; „Farbe = Art:“ unter den Kacheln nur mit vorhandenen Arten; Stift › „Wofür“ › Speichern per Tastatur → „Wofür gespeichert ✓“ in der Zeile der Kachel, Fokus auf dem Stift; „Wofür“ auf der Kachel in 390 px mit Trennstrich.
3. Zurückgestellt: Foto-Lesung von Enricos Trainingsblatt (Lehre 193), Kurzbefehl mit Workouts (E12, mit Enrico am iPhone).
4. Am Ende: Übergabe A406, Commit-Text, Begrüßungstext mit Titel, Projektstand.

## Geprüft in A405
- **Lauf 488 (A404, 7b77e78) grün**, build 2m 33s, deploy 8 s, nur Node-20-Warnungen (build und deploy). „2 Aus ES-zen“ leer, Briefkasten `offen` leer.
- **A404 online** (Prüfprofil „Prüfung A405“, danach gelöscht, Startseite leer): Einwilligung Medikamente; Kachel „Arsenicum Album D12“ (Homöopathisch, „Wofür“ Quelle Packung) und „Zopiclon 7,5 mg“ (ohne „Wofür“) → Kacheln ohne Art ✓, verschiedene Ränder ✓, „Wofür“ unter dem Namen, zwei Zeilen ✓; „Deine Kacheln“ mit Punkt und „Wofür: noch nichts eingetragen“ ✓; Stift und Speichern per Tastatur erreichbar ✓, gespeichert steht es auf der Kachel ✓; Entfernen → „… entfernt · Rückgängig“, Farbe der anderen bleibt ✓; 390 px ohne Überstand ✓.
- **Befunde (behoben):** Meldung „Wofür gespeichert ✓“ stand beim Knopf „Anlegen“ statt an der Kachel; Fokus ging nach „Speichern“ verloren (Feld verschwindet); „Wofür“ brach in 390 px mitten im Wort um („Schlafstörunge|n“); in „Deine Kacheln“ begann die Art-Zeile mit einem verwaisten „·“.

## Gebaut in A405
- **Farbe je Art** (Enrico 19.12. 20:28 „Bei den Medikamenten sollen es eine Farbe je Art sein“): `GROUP_COLORS` (acht Arten, nie Rot), `groupColor`, `tileColors` je Kennung nach Art – auch Mittel aus dem Plan und noch nicht umgezogene Kacheln. Darunter `ColorKey` „Farbe = Art:“ mit Punkt und Namen, nur für vorhandene Arten.
- **Zu „Homöopathisch … aus der Kachel raus“** (20:28): steht seit A404 nicht mehr auf der Kachel – Enrico sah vermutlich noch die Fassung vor Lauf 488 (online ab 20:28). In „Deine Kacheln“ (Verwaltung) bleibt die Art als kleine Zeile.
- `TileFuer`: Meldung in der Zeile der Kachel (`order__said`, 2 s), Fokus zurück auf den Stift (`data-pen`). `.tile__fuer` mit `hyphens: auto; overflow-wrap: break-word` (eigener Block, Lehre 213 gilt dort nicht).
- Hilfe `me-fuer` (Text, Ort `.medkey`), Handbuch Kap. 15 und Änderungsliste, LIESMICH, Lastenheft F-282, `a404.test.ts` (Farbe je Art), `a405.test.ts` (4). **Ganzer Lauf: 2866 grün** (1354 + 820 + 692), `tsc -p es-zen` sauber, Probebau gelungen, `live_project.py A405 2026-12-19`.

## Prüfliste A405 für Enrico (wenn er Zeit hat)
1. Medikamente: Kacheln derselben Art haben dieselbe Randfarbe; darunter klein „Farbe = Art:“.
2. „Eigene Kachel anlegen“ › „Deine Kacheln“ › Stift › „Wofür“ › Speichern → „Wofür gespeichert ✓“ direkt in dieser Zeile.

## Offen
- Fett-Ring (Antwort Enrico), A405 online prüfen (A406), E12 Kurzbefehl am iPhone, Foto-Lesung (zurückgestellt), Teilen von Plänen (später), P9 (76/75), Prüflisten A379–A405, Gemeinschaftspool zurückgestellt, Dashboard nach T1–T9.

## Lehren
- **215:** Wenn Enrico kurz nach einem Push etwas meldet, das schon gebaut ist, zuerst prüfen, ob der Lauf schon „deploy“ hatte – er sieht sonst die alte Fassung. Ihm dann „neu laden / Jetzt laden“ sagen.
- **216:** Ein Feld, das nach „Speichern“ verschwindet, nimmt den Fokus mit – Fokus gezielt auf den auslösenden Knopf zurücksetzen und die Meldung in dieselbe Zeile stellen, nicht in den Status eines anderen Bereichs.
- **217:** Farben zum Auseinanderhalten an das binden, wonach Enrico unterscheidet (hier: Art) – und sichtbar erklären, wenn die Kachel selbst keinen Text dazu trägt.
