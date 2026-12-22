/** A451 (Enrico 22.12.2026, 05:11): Der Launcher nutzt dasselbe Fenster wie die Library – neue Angaben an Sources gibt es damit überall */
import { describe, expect, it } from 'vitest';
import { launcherGroups } from './launcher';
import type { Workspace } from './types';
import { reducer } from './useWorkspace';
import { defaultWorkspace } from './workspace';

const read = (g: Record<string, unknown>) => Object.values(g)[0] as string;
const launcher = read(import.meta.glob('../components/Launcher.tsx', { query: '?raw', import: 'default', eager: true }));

describe('A451 Launcher', () => {
  it('hat kein eigenes Formular mehr, sondern „Source speichern/bearbeiten“', () => {
    expect(launcher).toContain('<BookmarkEditor'); expect(launcher).not.toContain('<form'); expect(launcher).toContain('L.edit(b.title)');
  });
  it('neue Kategorie, Tags und „Außerhalb“ kommen im Launcher an, andere Seiten der Domain bleiben, wie sie sind', () => {
    let ws: Workspace = { ...defaultWorkspace(), bookmarks: [], categories: [] };
    ws = reducer(ws, { type: 'addCategory', id: 'c1', name: 'Projekt E-Sources' });
    const b = { category: 'c1', tags: ['code', ' repo '], panels: [] };
    ws = reducer(ws, { type: 'saveBookmark', bookmark: { ...b, id: 'a', title: 'Doku', url: 'https://beispiel.de/a', open: 'out' } });
    ws = reducer(ws, { type: 'saveBookmark', bookmark: { ...b, id: 'b', title: 'Rest', url: 'https://beispiel.de/b' } });
    const g = launcherGroups(ws); expect(g.map((x) => [x.category?.name, x.items.map((i) => i.id)])).toEqual([['Projekt E-Sources', ['a']]]);
    expect(g[0]!.items[0]!.tags).toEqual(['code', 'repo']); expect(launcherGroups(ws, '#repo')).toHaveLength(1);
  });
});
