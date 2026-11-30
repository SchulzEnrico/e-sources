import { describe, expect, it } from 'vitest';
import { openHint, openOf, opensOutside, sourceAt, withOpen } from './sourceOpen';
import { inLauncher } from './launcher';
import { saveBookmark } from './bookmarks';
import { parseWorkspace } from './storage';
import { defaultWorkspace, setEmbed } from './workspace';
import type { Workspace } from './types';

const ws = (): Workspace => {
  const w = defaultWorkspace();
  return {
    ...w,
    bookmarks: [
      { id: 'a', title: 'Repo', url: 'https://github.com/enrico/e-sources', category: '', tags: [], panels: [], open: 'portal' },
      { id: 'b', title: 'Wiki', url: 'https://de.wikipedia.org/wiki/Hamburg', category: '', tags: [], panels: [], open: 'out' },
      { id: 'c', title: 'GitHub', url: 'https://github.com', category: '', tags: [], panels: [] },
      { id: 'd', title: 'MDN', url: 'https://developer.mozilla.org/de/', category: '', tags: [], panels: [] },
    ],
  } as Workspace;
};
const T = { autoIn: (h: string) => `in:${h}`, autoOut: (h: string) => `out:${h}`, portal: (h: string, b: boolean) => `p:${h}:${b}`, out: 'raus' };

/** V208 (F-37 Rest): Wahl je Source, wo sie aufgeht. */
describe('V208 Öffnen je Source', () => {
  it('ohne Wahl: automatisch nach der Domain', () => {
    const w = ws();
    expect(openOf(w.bookmarks[2])).toBe('auto');
    expect(opensOutside(w, 'https://github.com')).toBe(true);
    expect(opensOutside(w, 'https://developer.mozilla.org/de/')).toBe(false);
  });
  it('eigene Wahl geht vor der Domain – in beide Richtungen', () => {
    const w = ws();
    expect(opensOutside(w, 'https://github.com/enrico/e-sources')).toBe(false);
    expect(opensOutside(w, 'https://github.com/enrico/e-sources/')).toBe(false);
    expect(opensOutside(w, 'https://de.wikipedia.org/wiki/Hamburg')).toBe(true);
    // andere Seite derselben Domain bleibt bei der Domain
    expect(opensOutside(w, 'https://de.wikipedia.org/wiki/Berlin')).toBe(false);
    expect(opensOutside(w, 'https://github.com/anderes')).toBe(true);
  });
  it('Wahl je Source schlägt auch die eigene Domain-Wahl', () => {
    const w = setEmbed(ws(), 'https://de.wikipedia.org', true);
    expect(opensOutside(w, 'https://de.wikipedia.org/wiki/Hamburg')).toBe(true);
  });
  it('Launcher folgt der Wahl', () => {
    const w = ws();
    expect(inLauncher(w, w.bookmarks[0])).toBe(false);
    expect(inLauncher(w, w.bookmarks[1])).toBe(true);
    expect(inLauncher(w, w.bookmarks[2])).toBe(true);
    expect(inLauncher(w, w.bookmarks[3])).toBe(false);
  });
  it('sourceAt findet nur Sources mit eigener Wahl', () => {
    const w = ws();
    expect(sourceAt(w, 'https://github.com')).toBeUndefined();
    expect(sourceAt(w, 'https://GITHUB.com/enrico/e-sources')?.id).toBe('a');
  });
  it('withOpen setzt und entfernt das Feld', () => {
    const b = ws().bookmarks[0];
    expect('open' in withOpen(b, 'auto')).toBe(false);
    expect(withOpen(b, 'out').open).toBe('out');
  });
  it('Hinweis unter dem Rad', () => {
    const w = ws();
    expect(openHint(w, 'https://github.com/x', 'auto', T)).toBe('out:github.com');
    expect(openHint(w, 'https://developer.mozilla.org', 'auto', T)).toBe('in:developer.mozilla.org');
    expect(openHint(w, 'https://github.com/x', 'portal', T)).toBe('p:github.com:true');
    expect(openHint(w, 'https://a.de', 'out', T)).toBe('raus');
  });
  it('Speichern: gesetzt, entfernt, beim Ändern ohne Schlüssel erhalten', () => {
    let w = ws();
    const a = w.bookmarks[0];
    w = saveBookmark(w, { ...a, title: 'Neu' });
    expect(w.bookmarks[0].open).toBe('portal');
    w = saveBookmark(w, { ...a, open: undefined });
    expect(w.bookmarks[0].open).toBeUndefined();
    w = saveBookmark(w, { ...a, open: 'out' });
    expect(w.bookmarks[0].open).toBe('out');
  });
  it('Laden behält die Wahl, Unsinn fällt weg', () => {
    const w = ws();
    const raw = JSON.parse(JSON.stringify(w));
    raw.bookmarks[3].open = 'irgendwo';
    const back = parseWorkspace(raw)!;
    expect(back.bookmarks.find((b) => b.id === 'a')?.open).toBe('portal');
    expect(back.bookmarks.find((b) => b.id === 'b')?.open).toBe('out');
    expect(back.bookmarks.find((b) => b.id === 'd')?.open).toBeUndefined();
  });
});
