import { describe, expect, it } from 'vitest';
import { defaultWorkspace } from './workspace';
import { openMap, sourcesSummary, whereOpen } from './sourceMap';
import type { Workspace } from './types';

/** F-35 (V199): Gesamtübersicht der Sources – wo ist welche Source offen. */
function ws(): Workspace {
  const w = defaultWorkspace();
  const p = w.panels[0];
  const panels = [
    { ...p, id: 'p1', name: 'Eins', tabs: [{ id: 't1', url: 'https://Example.com/a/' }, { id: 't2', url: 'https://other.org' }], activeTab: 't2' },
    { ...p, id: 'p2', name: 'Zwei', win: 'w2', tabs: [{ id: 't3', url: 'https://example.com/a' }], activeTab: 't3' },
  ];
  return {
    ...w,
    panels,
    windows: [{ id: 'w2', name: 'Zweiter Desk' }] as Workspace['windows'],
    bookmarks: [
      { id: 'b1', title: 'A', url: 'https://example.com/a', category: 'c1' },
      { id: 'b2', title: 'B', url: 'https://nirgends.de', category: '' },
      { id: 'b3', title: 'C', url: 'https://other.org/', category: 'c1' },
    ] as Workspace['bookmarks'],
  };
}

describe('F-35 Gesamtübersicht der Sources (V199)', () => {
  it('findet offene Sources über Schreibweise und Schrägstrich hinweg, sichtbare Tabs zuerst', () => {
    const w = ws();
    const m = openMap(w);
    const a = whereOpen(m, 'https://example.com/a');
    expect(a.map((x) => x.panel)).toEqual(['p2', 'p1']);
    expect(a[0].deskName).toBe('Zweiter Desk');
    expect(a[1].front).toBe(false);
    expect(whereOpen(m, 'https://nirgends.de').length).toBe(0);
  });
  it('Zusammenfassung: Kategorien, Sources, davon offen', () => {
    expect(sourcesSummary(ws())).toEqual({ cats: 2, total: 3, open: 2 });
  });
});
