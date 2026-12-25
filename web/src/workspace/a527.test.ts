import { describe, expect, it } from 'vitest';
import { categoryBefore, deleteCategory, restoreCategory, NO_CATEGORY } from './bookmarks';
import { defaultWorkspace } from './workspace';
import type { Workspace } from './types';

/** A527 (F-291): Kategorie löschen und zurückholen */
describe('A527 (F-291): gelöschte Kategorie zurückholen', () => {
  const base = defaultWorkspace();
  const ws: Workspace = {
    ...base,
    categories: [{ id: 'a', name: 'A' }, { id: 'b', name: 'B', icon: 'star' }, { id: 'c', name: 'C' }],
    bookmarks: [
      { id: '1', url: 'https://a.example/', title: 'Eins', category: 'b', tags: [], panels: [] },
      { id: '2', url: 'https://b.example/', title: 'Zwei', category: NO_CATEGORY, tags: [], panels: [] },
    ],
    panels: base.panels.map((p, i) => (i === 0 ? { ...p, category: 'b' } : p)),
    siteCategory: { 'b.example': 'b', 'c.example': 'c' },
  };
  it('steht danach mit Zeichen, Platz und Zuordnungen wie vorher da', () => {
    const back = restoreCategory(deleteCategory(ws, 'b'), categoryBefore(ws, 'b')!);
    expect(back.categories).toEqual(ws.categories);
    expect(back.bookmarks).toEqual(ws.bookmarks);
    expect(back.panels).toEqual(ws.panels);
    expect(back.siteCategory).toEqual(ws.siteCategory);
  });
  it('lässt in Ruhe, was inzwischen eine andere Kategorie hat, und legt nichts doppelt an', () => {
    const before = categoryBefore(ws, 'b')!;
    const gone = deleteCategory(ws, 'b');
    const moved = { ...gone, bookmarks: gone.bookmarks.map((b) => (b.id === '1' ? { ...b, category: 'c' } : b)) };
    expect(restoreCategory(moved, before).bookmarks[0].category).toBe('c');
    expect(restoreCategory(ws, before)).toBe(ws);
    expect(categoryBefore(ws, 'x')).toBeNull();
  });
});
