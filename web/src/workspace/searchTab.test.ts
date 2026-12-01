/** V228 (Enrico 01.12. 09:20–09:32): Suchfeld zum Herausziehen mit roter Lasche; „… suchen“ und „Im Cockpit …“ raus aus „New“. */
import { describe, expect, it } from 'vitest';
import { NEW_TEXT, SEARCH_TEXT } from './terms';
import { HELP } from './help';
import { TOURS } from './tour';

describe('Suche als Lasche (V228)', () => {
  it('Lasche hat Aufschrift, deutsche Beschriftung und nennt Kürzel und Esc', () => {
    expect(SEARCH_TEXT.tag).toBe('PULL TO SEARCH');
    expect(SEARCH_TEXT.tagLabel).toBe('Suche herausziehen');
    expect(SEARCH_TEXT.tagHint).toContain('Strg/⌘+K');
    expect(SEARCH_TEXT.tagHint).toContain('Esc');
  });
  it('Hilfe „Suchen“ erklärt die Lasche und beantwortet „Wo ist das Suchfeld geblieben?“', () => {
    const h = HELP.find((e) => e.id === 'search')!;
    expect(h.text).toContain('Lasche');
    expect(h.questions).toContain('Wo ist das Suchfeld geblieben?');
    expect(h.words).toContain('Lasche');
  });
  it('Touren zeigen auf die Lasche, nicht mehr auf das Feld in der Mitte', () => {
    const all = JSON.stringify(TOURS);
    expect(all).not.toContain('.tb-center .search');
    expect(all).toContain('.search-tab');
  });
  it('„New“ enthält nur Neues – kein „… suchen“, kein „Im Cockpit …“', () => {
    const keys = Object.keys(NEW_TEXT);
    for (const k of ['findPortal', 'findSource', 'findDoc', 'findTask', 'findProject', 'findHint']) expect(keys).not.toContain(k);
    expect(NEW_TEXT.pages.source.hint).not.toContain('suchen');
    const h = HELP.find((e) => e.id === 'newMenu')!;
    for (const old of ['Portal suchen', 'Notiz suchen', 'Dokument suchen', 'Projekt suchen', 'Source suchen', 'Im Cockpit ordnen']) expect(h.text).not.toContain(old);
  });
});
