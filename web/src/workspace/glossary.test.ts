import { describe, it, expect } from 'vitest';
import { glossary, glossFilter, glossLetters, letterOf, splitTerm, termKey } from './glossary';

describe('Glossar (V173, F-208)', () => {
  it('teilt „Name = Erklärung“', () => {
    expect(splitTerm('Stern = ein Sheet markieren')).toEqual({ term: 'Stern', text: 'Ein Sheet markieren' });
    expect(splitTerm('Ohne Gleichheitszeichen')).toBeNull();
    expect(termKey('Alter einer Karte (Work Item Age)')).toBe('alter einer karte');
  });
  it('Anfangsbuchstabe ohne Umlaut, Zeichen unter #', () => {
    expect(letterOf('Übersicht')).toBe('U');
    expect(letterOf('„Wenn … dann …“')).toBe('W');
    expect(letterOf('3D')).toBe('#');
  });
  it('enthält Begriffe aus terms.ts und der Hilfe, sortiert und ohne Doppelte', () => {
    const g = glossary();
    expect(g.length).toBeGreaterThan(40);
    const names = g.map((e) => termKey(e.term));
    expect(new Set(names).size).toBe(names.length);
    expect(g.some((e) => e.term === 'Desk' && e.help)).toBe(true);
    expect(g.some((e) => e.term === 'PSP')).toBe(true);
    const sorted = [...g].sort((a, b) => a.term.localeCompare(b.term, 'de', { sensitivity: 'base' }));
    expect(g.map((e) => e.id)).toEqual(sorted.map((e) => e.id));
    expect(glossLetters(g)[0]).toBe('A');
  });
  it('Suche: alle Wörter, Treffer im Begriff zuerst', () => {
    const g = glossary();
    const r = glossFilter(g, 'kanban');
    expect(r.length).toBeGreaterThan(0);
    expect(r[0].term.toLowerCase()).toContain('kanban');
    expect(glossFilter(g, '')).toBe(g);
    expect(glossFilter(g, 'xyzqq')).toEqual([]);
  });
});
