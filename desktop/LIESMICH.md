# Desktop-App (F-80)

**Bauen und starten:** Doppelklick auf `E-Sources bauen und öffnen.command`. Die fertige App liegt danach in `build/`. Neu bauen ist nur nötig, wenn das Zahnrad-Menü von E-Sources eine neue Fassung der Desktop-App meldet; E-Sources selbst kommt immer aktuell aus dem Netz.

**Speicher der App:** `~/Library/Application Support/E-Sources`. Er ist vom Browser getrennt und bleibt beim Neubau erhalten. Die Übernahme der Daten aus dem Browser ist Schritt 4.

| Datei | Inhalt |
| --- | --- |
| `e-sources/main.js` | Schritt 2: Fenster, Menüleiste, Rechte, was in der App und was im Browser öffnet |
| `e-sources/preload.js` | die feste Liste der Zugriffe, bisher nur die Fassung der App |
| `e-sources/offline.html` | Seite für den allerersten Start ohne Internet |
| `e-sources/package.json` | Fassung der App. Bei jeder Änderung in diesem Ordner erhöhen, zusammen mit `DESKTOP_VERSION` in `web/src/workspace/desktop.ts` |
| `pruefen/app.mjs` | Prüfung unter Linux: in `web/` `npx vite build`, hier `LANGUAGE=de xvfb-run -a node pruefen/app.mjs <Ordner für Bilder>` |
| `protokoll/` (nur lokal) | Ablauf des Bauens und Ergebnis der Probe |

Den Start ohne Internet macht der Dienst `sw.js` möglich (`web/vite.config.ts`), eingerichtet von `keepOffline()` in `web/src/workspace/desktop.ts`, nur in der App.

## Schritt 1: Probe (A476, bestanden)

`Probe bauen und öffnen.command`, `app/` und `pruefen/pruefen.mjs`: GitHub, ChatGPT und Google in je einem Portal, darüber Menü und Pad. Name und Speicher („E-Sources Probe“) sind von der App getrennt. Die Regeln für fremde Seiten in `app/main.js` sind die Vorlage für Schritt 3.
