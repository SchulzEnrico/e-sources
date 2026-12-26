import { describe, expect, it } from 'vitest';
import { parseWheels } from './feedback';
import { ownPage, previewKind, rowPicked } from './sourcePreview';
import * as Wo from './wheelOrder';
import { defaultWorkspace } from './workspace';

describe('A531 (F-220): Cockpit-Rad mit fester Reihenfolge', () => {
  const ids = ['sources', 'portals', 'named', 'notes', 'tasks', 'decisions', 'persons', 'layouts', 'feedback'];
  const uses: Record<string, number> = { notes: 9, tasks: 7, portals: 5, layouts: 3 };
  const show = (p?: Parameters<typeof Wo.arrange>[1]) => Wo.arrange(ids, p, (x) => uses[x] ?? 0, 'portals', false);
  it('bleibt stehen, gleich wie oft etwas gewählt wird', () => {
    expect(show()).toEqual(ids);
    expect(show({ hidden: ['named'] })).toEqual(ids.filter((x) => x !== 'named'));
    expect(Wo.reordered(ids, show(), undefined, false)).toBe(false);
  });
  it('selbst umordnen geht vor', () => {
    expect(show(Wo.move(undefined, ids, 'portals', -1)!).slice(0, 3)).toEqual(['portals', 'sources', 'named']);
  });
  it('„Automatisch ordnen“ lässt sich einschalten, übersteht das Speichern und geht wieder aus', () => {
    const on = Wo.setAuto(undefined, true, false);
    expect(on).toEqual({ auto: true });
    expect(show(on).slice(0, 3)).toEqual(['notes', 'tasks', 'portals']);
    expect(parseWheels({ cockpit: on })).toEqual({ cockpit: { auto: true } });
    expect(Wo.setAuto(on, false, false)).toEqual({});
  });
});

describe('A531 (F-291): Vorschau in der Library', () => {
  const ws = defaultWorkspace();
  const S = (...x: string[]) => new Set(x);
  it('zeigt Webseiten, sonst einen Hinweis', () => {
    expect(previewKind(ws, 'https://de.wikipedia.org/wiki/Hamburg', false)).toBe('page');
    expect(previewKind(ws, 'https://github.com/', false)).toBe('blocked');
    expect(previewKind(ws, 'https://schulzenrico.github.io/e-sources/', true)).toBe('self');
    for (const u of ['', 'mailto:a@b.de', 'javascript:alert(1)', 'file:///x']) expect(previewKind(ws, u, false), u).toBe('odd');
  });
  it('„Außerhalb öffnen“ an der Source verhindert die Vorschau nicht', () => {
    const b = { ...ws.bookmarks[0]!, url: 'https://de.wikipedia.org/', open: 'out' as const };
    expect(previewKind({ ...ws, bookmarks: [b] }, b.url, false)).toBe('page');
  });
  it('E-Sources zeigt sich nicht selbst, ES-zen schon', () => {
    const base = 'https://schulzenrico.github.io/e-sources/';
    expect(ownPage(base, base)).toBe(true);
    expect(ownPage(`${base}es-zen/`, base)).toBe(false);
    expect(ownPage('https://schulzenrico.github.io/', base)).toBe(false);
  });
  it('gehört zur gerade angewählten Zeile', () => {
    expect(rowPicked(S(), S('a'))).toBe('a');
    expect(rowPicked(S('a'), S('a', 'b'))).toBe('b');
    expect(rowPicked(S('a', 'b'), S('a'))).toBeNull(); // abgewählt
    expect(rowPicked(S(), S('a', 'b', 'c'))).toBeNull(); // „Alle wählen“
    expect(rowPicked(S('a'), S('a'))).toBeUndefined();
  });
});
