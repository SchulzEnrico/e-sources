import { describe, expect, it } from 'vitest';
import { sameAddress, sourceSuggestions, suggestSourceCategory, suggestTitle, titleFromUrl, weakTitle } from './sourceSuggest';
import { CHECK_DAYS, checkDue, memoAfter, parseMemo } from './linkCheck';
import { defaultWorkspace } from './workspace';
import type { Workspace } from './types';

const ws = (): Workspace => {
  const w = defaultWorkspace();
  return {
    ...w,
    categories: [{ id: 'c1', name: 'Lernen' }, ...w.categories.filter((c) => c.id !== 'c1')],
    bookmarks: [
      { id: 'b1', title: 'MDN', url: 'https://developer.mozilla.org/de/docs/Web', category: 'c1', tags: [], panels: [] },
      { id: 'b2', title: 'Wiki', url: 'https://de.wikipedia.org/wiki/Hamburg', category: '', tags: [], panels: [] },
    ],
  } as Workspace;
};

/** V207 (F-38 Rest): Vorschläge beim Speichern einer Source. */
describe('V207 Vorschläge beim Speichern', () => {
  it('schwacher Titel: leer, Adresse, Host', () => {
    expect(weakTitle('', 'https://a.de/x')).toBe(true);
    expect(weakTitle('https://a.de/x', 'https://a.de/x')).toBe(true);
    expect(weakTitle('a.de', 'https://www.a.de/x')).toBe(true);
    expect(weakTitle('www.a.de/x', 'a.de/x')).toBe(true);
    expect(weakTitle('Mein Titel', 'https://a.de/x')).toBe(false);
  });
  it('Titel aus der Adresse, eigener Titel bleibt', () => {
    expect(titleFromUrl('https://de.wikipedia.org/wiki/elbphilharmonie')).toBe('Elbphilharmonie · de.wikipedia.org');
    expect(titleFromUrl('github.com')).toBe('Github.com');
    expect(titleFromUrl('')).toBe('');
    expect(suggestTitle('', 'https://de.wikipedia.org/wiki/Hamburg')).toBe('Hamburg · de.wikipedia.org');
    expect(suggestTitle('Hamburg', 'https://de.wikipedia.org/wiki/Hamburg')).toBeNull();
  });
  it('Kategorie nur bei „Ohne Kategorie“, gelernt aus der Library', () => {
    const w = ws();
    expect(suggestSourceCategory(w, 'https://developer.mozilla.org/de/docs/CSS', '')?.id).toBe('c1');
    expect(suggestSourceCategory(w, 'https://developer.mozilla.org/de/docs/CSS', 'c1')).toBeNull();
    expect(suggestSourceCategory(w, '', '')).toBeNull();
  });
  it('gleiche Adresse erkennen, sich selbst nicht', () => {
    const w = ws();
    expect(sameAddress(w, 'https://de.wikipedia.org/wiki/Hamburg/', 'neu')?.id).toBe('b2');
    expect(sameAddress(w, 'https://de.wikipedia.org/wiki/Hamburg', 'b2')).toBeUndefined();
    const s = sourceSuggestions(w, { id: 'neu', title: '', url: 'https://www.example.org/start', category: '' });
    expect(s.symbol).toBe('example.org');
    expect(s.title).toBe('Start · example.org');
    expect(s.same).toBeUndefined();
  });
});

describe('V207 regelmäßig von selbst prüfen', () => {
  it('fällig nach Zeitraum, aus nie', () => {
    const now = new Date('2026-12-10T10:00:00Z');
    expect(checkDue({ every: 'off', down: [] }, now)).toBe(false);
    expect(checkDue({ every: 'week', down: [] }, now)).toBe(true);
    expect(checkDue({ every: 'week', at: '2026-12-05T10:00:00Z', down: [] }, now)).toBe(false);
    expect(checkDue({ every: 'week', at: '2026-12-03T10:00:00Z', down: [] }, now)).toBe(true);
    expect(checkDue({ every: 'month', at: '2026-12-03T10:00:00Z', down: [] }, now)).toBe(false);
    expect(CHECK_DAYS.month).toBe(30);
  });
  it('Stand lesen und nach der Prüfung merken', () => {
    expect(parseMemo(null)).toEqual({ every: 'off', down: [] });
    expect(parseMemo('kaputt')).toEqual({ every: 'off', down: [] });
    expect(parseMemo('{"every":"week","down":["https://x.de",3],"at":"2026-12-01T00:00:00Z"}')).toEqual({ every: 'week', down: ['https://x.de'], at: '2026-12-01T00:00:00Z' });
    const m = memoAfter({ every: 'week', down: [] }, new Map([['https://a.de', 'ok'], ['https://b.de', 'down'], ['note:1', 'skip']] as const), new Date('2026-12-10T10:00:00Z'));
    expect(m).toEqual({ every: 'week', down: ['https://b.de'], at: '2026-12-10T10:00:00.000Z', total: 2 });
  });
});
