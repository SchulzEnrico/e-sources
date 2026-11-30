import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as SH from './sortHelp';
import { suggestCategory } from './category';
import { cleanSortRename } from './sortHelp';

let n = 0;
const id = () => `n${++n}`;
const bm = (bid: string, url: string, category = '') => ({ id: bid, title: bid, url, category }) as never;

describe('Sortierhilfe: eigene Vorschläge (V224, Doc V224 Option B)', () => {
  const base = () =>
    ({
      ...W.defaultWorkspace(),
      categories: [{ id: 'dt', name: 'Dev Tools' }, { id: 'wd', name: 'Web Dev' }],
      bookmarks: [bm('a', 'https://github.com/x'), bm('b', 'https://gist.github.com/y'), bm('c', 'https://react.dev/learn'), bm('d', 'https://www.youtube.com/w')],
    }) as never as ReturnType<typeof W.defaultWorkspace>;

  it('ohne eigene Zuordnung: eingebaute Liste', () => {
    const g = SH.sortGroups(base()).find((x) => x.domain === 'react.dev')!;
    expect(g.suggestion).toBe('Entwicklung');
    expect(g.from).toBe('known');
  });
  it('Einsortieren merkt sich Seite → Kategorie, auch für Unterseiten', () => {
    const ws = SH.sortInto(base(), ['a'], 'Dev Tools', id);
    expect(ws.siteCategory).toEqual({ 'github.com': 'dt' });
    const g = SH.sortGroups(ws).find((x) => x.domain === 'gist.github.com')!;
    expect(g.suggestion).toBe('Dev Tools');
    expect(g.from).toBe('site');
  });
  it('genauere Zuordnung geht vor, ausgeschaltete zählt nicht', () => {
    let ws = { ...base(), siteCategory: { 'github.com': 'dt', 'gist.github.com': 'wd' } };
    expect(SH.siteRuleName(ws, 'gist.github.com')).toBe('Web Dev');
    ws = { ...ws, rulesOff: ['site:gist.github.com'] };
    expect(SH.siteRuleName(ws, 'gist.github.com')).toBe('Dev Tools');
    expect(SH.siteRuleName({ ...ws, siteCategory: { 'react.dev': '' } }, 'react.dev')).toBe('');
  });
  it('„ohne Kategorie“ gewählt → kein Vorschlag', () => {
    const g = SH.sortGroups({ ...base(), siteCategory: { 'react.dev': '' } }).find((x) => x.domain === 'react.dev')!;
    expect(g.suggestion).toBe(null);
  });
  it('eingebaute Namen umbenennen und abschalten – in Gruppen, beim Tippen und für Portale', () => {
    let ws = SH.setSortRename(base(), 'Entwicklung', 'Web Dev');
    expect(ws.sortRename).toEqual({ Entwicklung: 'Web Dev' });
    expect(SH.sortGroups(ws).find((x) => x.domain === 'react.dev')!.suggestion).toBe('Web Dev');
    expect(SH.categoryHints(ws, 'ent').map((h) => h.name)).toEqual([]);
    expect(suggestCategory(ws, 'https://react.dev/x')).toEqual({ id: 'wd', name: 'Web Dev', from: 'known' });
    ws = SH.setSortRename(ws, 'Video', '');
    expect(SH.sortGroups(ws).find((x) => x.domain === 'youtube.com')!.suggestion).toBe(null);
    expect(SH.categoryHints(ws, 'vid')).toEqual([]);
    ws = SH.setSortRename(SH.setSortRename(ws, 'Video', undefined), 'Entwicklung', 'Entwicklung');
    expect(ws.sortRename).toBe(undefined);
    expect(SH.setSortRename(ws, 'Gibt es nicht', 'x')).toBe(ws);
  });
  it('Laden prüft die Umbenennungen', () => {
    expect(cleanSortRename({ Entwicklung: ' Dev Tools ', Quatsch: 'x', Video: 3 })).toEqual({ Entwicklung: 'Dev Tools' });
    expect(cleanSortRename([])).toBe(undefined);
    expect(SH.KNOWN_NAMES.length).toBe(11);
  });
});
