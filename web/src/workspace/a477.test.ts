/** A477 (F-219, Enrico 23.12. 06:18 „gut auf die Farben im Rahmen achten“): Der Rahmen einer Knopfleiste läuft durch. */
// @ts-ignore – @types/node ist nicht installiert
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DESKTOP_VERSION, desktopOutdated, desktopVersion } from './desktop';

const app: string = readFileSync('src/App.css', 'utf8');
const zen: string = readFileSync('es-zen/src/zen.css', 'utf8');

describe('A477 Knopfleisten: durchlaufender Rahmen', () => {
  it('ES-zen: Die Leiste trägt Fläche und Rahmen, die Knöpfe in Ruhe nicht', () => {
    expect(zen).toMatch(/\n\.kbar \{[^}]*border: 1px solid transparent;[^}]*background: var\(--key\); background-origin: border-box;/);
    expect(zen).toContain('.pad__head .kbar > button:not(:active) { background: none; box-shadow: none; }');
  });
  it('E-Sources: Chromrahmen der Kopfleiste liegt auf der Leiste, die Knöpfe darin sind durchsichtig', () => {
    const block = app.slice(app.indexOf('A477 (Enrico 23.12. 06:18'));
    expect(block).toMatch(/\.tb-sysbar \{\s*border-radius: 999px;[^}]*border-box;\s*border: 1px solid transparent;/);
    expect(block).toMatch(/\.tb-sysbar :is\(\.tb-bell, \.tb-sync, \.tb-gear\) \{ background: none;/);
  });
  it('E-Sources: „⋮“ und Vollbild im Pad teilen sich eine Fläche, in allen Designs', () => {
    expect(app).toMatch(/\n:root \.pad \.pad__head[^{]*:has\(\+ \.pad__full\)::before \{ content: ''/);
  });
});

describe('A477 Desktop-App (F-80, Schritt 2)', () => {
  const read = (f: string): string => readFileSync(`../desktop/${f}`, 'utf8');

  it('die erwartete Fassung der Hülle ist die im Ordner desktop/', () => {
    expect(JSON.parse(read('e-sources/package.json')).version).toBe(DESKTOP_VERSION);
  });

  it('erkennt die App nur an einer gültigen Fassung, im Browser nie', () => {
    expect(desktopVersion({})).toBeNull();
    expect(desktopVersion({ esApp: { fassung: 'x' } })).toBeNull();
    expect(desktopVersion({ esApp: { fassung: '1.3.0' } })).toBe('1.3.0');
  });

  it('meldet nur eine ältere Hülle, Zahlen statt Buchstaben verglichen', () => {
    expect(desktopOutdated(null)).toBe(false);
    expect(desktopOutdated('1.0.0', '1.0.0')).toBe(false);
    expect(desktopOutdated('1.9.0', '1.10.0')).toBe(true);
    expect(desktopOutdated('2.0.0', '1.10.0')).toBe(false);
  });

  it('Name, Kennung und Ort der Daten bleiben gleich (sonst wären die Daten nach dem Neubau weg)', () => {
    const cmd = read('E-Sources bauen und öffnen.command');
    expect(cmd).toContain('NAME="E-Sources"\n');
    expect(cmd).toContain('KENNUNG="io.github.schulzenrico.e-sources"\n');
    const main = read('e-sources/main.js');
    expect(main).toContain("path.join(app.getPath('appData'), 'E-Sources')");
    expect(main).toContain("'https://schulzenrico.github.io/e-sources/'");
    for (const must of ['contextIsolation: true', 'sandbox: true', 'nodeIntegration: false', 'setPermissionRequestHandler', 'setPermissionCheckHandler']) expect(main).toContain(must);
  });
});
