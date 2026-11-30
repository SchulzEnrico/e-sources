import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as SH from './sortHelp';

describe('Sortierhilfe: Vorschläge beim Tippen (V223)', () => {
  const ws = { ...W.defaultWorkspace(), categories: [{ id: 'c1', name: 'Java' }, { id: 'c2', name: 'Bewerbung' }] } as never;
  it('eigene Kategorien zuerst, dann bekannte', () => {
    const all = SH.categoryHints(ws, '');
    expect(all[0]).toEqual({ name: 'Java', mine: true });
    expect(all.length).toBeLessThanOrEqual(SH.HINTS_MAX);
  });
  it('filtert nach Wortanfang, dann mitten im Wort, ohne Groß/klein', () => {
    expect(SH.categoryHints(ws, 'ent').map((h) => h.name)).toEqual(['Entwicklung']);
    expect(SH.categoryHints(ws, 'kal').map((h) => h.name)).toEqual(['Mail & Kalender']);
    expect(SH.categoryHints(ws, 'wer').map((h) => h.name)).toEqual(['KI-Werkzeuge', 'Bewerbung', 'Netzwerk']);
  });
  it('eingetippte Namen anderer Gruppen, ohne Doppelte', () => {
    expect(SH.categoryHints(ws, 'sp', ['Sport', 'java']).map((h) => h.name)).toEqual(['Sport']);
    expect(SH.categoryHints(ws, 'jav', ['java'])).toEqual([{ name: 'Java', mine: true }]);
  });
});
