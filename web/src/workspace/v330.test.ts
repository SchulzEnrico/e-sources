import { describe, expect, it } from 'vitest';
import * as Pl from './pruefliste';
import { APP_VERSION } from './feedback';

const fsMod = async (): Promise<any> => {
  const name = 'node:fs';
  return import(/* @vite-ignore */ name);
};
const root = (): string => String((globalThis as any).process.cwd()).replace(/\/src\/?.*$/, '') + '/src/';

// V330 (Enrico V329 06:49 „Diese Auflistung brauchen wir da eigentlich nicht. Gleiches gibt es doch auch im Cockpit.
// Hier nimmt sie nur Platz weg“): Der Streifen „Alle Aufgaben“ über den Pads zeigt nur Titel, Zahlen und Knöpfe.

const stripBranch = async (): Promise<string> => {
  const fs = await fsMod();
  const src: string = fs.readFileSync(root() + 'components/TaskDesk.tsx', 'utf8');
  const a = src.indexOf('if (p.strip) {');
  const b = src.indexOf('\n    );\n  }', a);
  expect(a).toBeGreaterThan(0);
  expect(b).toBeGreaterThan(a);
  return src.slice(a, b);
};

describe('V330 Streifen „Alle Aufgaben“ ohne Liste', () => {
  it('keine Liste, kein Rad, kein Sortieren, kein „Mehrere …“ im Streifen', async () => {
    const s = await stripBranch();
    for (const gone of ['{dueItems(', '{showWheel}', '{sortWheel}', '{pickTools}', '{spreadDlg}', 'tdk__striplist', 'tdk__stripnone']) {
      expect(s).not.toContain(gone);
    }
  });
  it('Titel, Neu-Knöpfe, Bühne und Übersicht bleiben', async () => {
    const s = await stripBranch();
    expect(s).toContain('tdk__striptitle');
    expect(s).toContain('tdk__stripnew');
    expect(s).toContain('tdk__stagebtn');
    expect(s).toContain('onClick={p.onOverview}');
  });
  it('die Zahlen sind ein Knopf ins Cockpit „Aufgaben“ (Tastatur: echter button)', async () => {
    const s = await stripBranch();
    expect(s).toMatch(/<button type="button" className="tdk__pillbtn" onClick=\{p\.onOverview\} title=\{TX\.overviewHint\}>/);
  });
  it('CSS: Knöpfe rechts, alte Listen- und Auswahlregeln des Streifens entfernt, Fokus sichtbar', async () => {
    const fs = await fsMod();
    const css: string = fs.readFileSync(root() + 'App.css', 'utf8');
    expect(css).toContain('.tdk--strip > .tdk__stripnew { margin-left: auto; }');
    expect(css).not.toContain('.tdk__striplist');
    expect(css).not.toContain('.tdk__stripnone');
    expect(css).not.toContain('.tdk--strip:has(> .tdk__pickbar)');
    expect(css).toContain('.tdk__pillbtn:focus-visible { outline: 2px solid var(--accent);');
  });
  it('der große Task Desk behält Liste, Sortieren und „Mehrere …“', async () => {
    const fs = await fsMod();
    const src: string = fs.readFileSync(root() + 'components/TaskDesk.tsx', 'utf8');
    const full = src.slice(src.indexOf('\n    );\n  }', src.indexOf('if (p.strip) {')));
    for (const kept of ['{showWheel}', '{sortWheel}', '{pickTools}', '{spreadDlg}']) expect(full).toContain(kept);
  });
});

describe('V330 Laufband bestimmt nie die Breite seines Behälters', () => {
  it('Fenster des Laufbands ohne eigene Breite (sonst wächst die Kanban-Spalte mit dem Text und das Band läuft nie)', async () => {
    const fs = await fsMod();
    const css: string = fs.readFileSync(root() + 'App.css', 'utf8');
    expect(css).toContain('.tick__win { contain: inline-size; }');
  });
});

describe('V330 Prüfliste und Version', () => {
  it('neue Punkte 211–212 am Ende', () => {
    expect(Pl.PRUEFLISTE.slice(210, 212).map((p) => p.nr)).toEqual([211, 212]);
    expect(Pl.PRUEFLISTE.length).toBeGreaterThanOrEqual(212);
  });
  it('APP_VERSION ab V330', () => expect(Number(APP_VERSION.slice(1))).toBeGreaterThanOrEqual(330));
});
