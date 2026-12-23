# Desktop-App (F-80), Schritt 1: Probe

Kleine Electron-App mit GitHub, ChatGPT und Google in je einem Portal, darüber ein Menü und ein schwebendes Pad (Prüfliste). E-Sources selbst ist noch nicht umgebaut.

**Starten:** Doppelklick auf `Probe bauen und öffnen.command`. Die fertige App liegt danach in `build/`. Name und Speicher („E-Sources Probe“) sind von der späteren App getrennt.

| Datei | Inhalt |
| --- | --- |
| `app/main.js` | Fenster, Regeln für fremde Seiten (Rechte, neue Fenster), Protokoll |
| `app/preload.js` | die feste Liste der Zugriffe für die Oberfläche |
| `app/probe.*` | Oberfläche; `<webview>` entsteht nur in `neueSeite()` |
| `pruefen/pruefen.mjs` | Prüfung unter Linux: `xvfb-run -a node pruefen/pruefen.mjs <Ordner für Bilder>` |
| `protokoll/` (nur lokal) | Ergebnis der Probe für Claude: Zeit, Punkt, Name des Servers, Antwort-Code, angemeldet ja/nein. Keine Kennwörter, keine Inhalte |
