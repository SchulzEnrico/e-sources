import { describe, expect, it } from 'vitest';
import * as Cm from './comments';
import * as Ps from './persons';
import { defaultWorkspace } from './workspace';
import { PRUEFLISTE } from './pruefliste';
import { COMMENT_TEXT, GIST_VERSIONS_TEXT, MAIL_TEXT } from './terms';
import { EN } from './terms.en';

describe('V306 Namensvorschläge hinter „@“', () => {
  it('erkennt die angefangene Erwähnung', () => {
    expect(Cm.mentionQuery('Hallo @cl', 9)).toEqual({ start: 6, q: 'cl' });
    expect(Cm.mentionQuery('@', 1)).toEqual({ start: 0, q: '' });
    expect(Cm.mentionQuery('mail@cl', 7)).toBeNull();
    expect(Cm.mentionQuery('@cl\nweiter', 11)).toBeNull();
    expect(Cm.mentionQuery('kein at', 7)).toBeNull();
  });
  it('Namen mit Leerzeichen bleiben im Spiel', () => {
    expect(Cm.mentionQuery('@Hr Mei', 7)).toEqual({ start: 0, q: 'Hr Mei' });
  });
  const P = [{ id: 'a', name: 'Claude' }, { id: 'b', name: 'Hr Meier Geschäftsführer' }, { id: 'c', name: 'Enrico Schulz' }];
  it('Anfang vor Wort, volle Namen', () => {
    expect(Cm.mentionMatches(P, 'cl').map((p) => p.name)).toEqual(['Claude']);
    expect(Cm.mentionMatches(P, 'mei').map((p) => p.name)).toEqual(['Hr Meier Geschäftsführer']);
    expect(Cm.mentionMatches(P, 'hr m').map((p) => p.id)).toEqual(['b']);
    expect(Cm.mentionMatches(P, '').length).toBe(3);
    expect(Cm.mentionMatches(P, 'xyz')).toEqual([]);
  });
  it('ganz ausgeschrieben: keine Liste mehr', () => expect(Cm.mentionMatches(P, 'Claude')).toEqual([]));
  it('übernehmen ersetzt die Eingabe durch den vollen Namen', () => {
    expect(Cm.applyMention('Hi @cl', 6, 3, 'Claude')).toEqual({ text: 'Hi @Claude ', caret: 11 });
    expect(Cm.applyMention('@hr m danke', 5, 0, 'Hr Meier')).toEqual({ text: '@Hr Meier danke', caret: 10 });
  });
});

describe('V306 Verfasser → Person', () => {
  it('Claude, ich und Unbekannte', () => {
    const ws = defaultWorkspace();
    expect(Ps.personOfName(ws, 'Claude').id).toBe(Ps.CLAUDE_ID);
    expect(Ps.personOfName(ws, undefined).id).toBe(Ps.meOf(ws).id);
    expect(Ps.personOfName(ws, 'Gast').name).toBe('Gast');
  });
});

describe('V306 Texte', () => {
  it('Englisch für Mitteilungen, Briefkasten und Fassungen', () => {
    const en = EN as unknown as Record<string, Record<string, unknown>>;
    for (const k of Object.keys(MAIL_TEXT)) expect(k in en.MAIL_TEXT).toBe(true);
    for (const k of Object.keys(GIST_VERSIONS_TEXT)) expect(k in en.GIST_VERSIONS_TEXT).toBe(true);
    expect(GIST_VERSIONS_TEXT.loaded('06.12., 11:00', 1)).toContain('1 Notiz)');
    expect(COMMENT_TEXT.suggestNone('xyz')).toContain('„xyz“');
    expect('suggestKeys' in en.COMMENT_TEXT).toBe(true);
  });
  it('Prüfpunkte 137–141', () => {
    const neu = PRUEFLISTE.slice(136, 141);
    expect(neu.map((p) => p.nr)).toEqual([137, 138, 139, 140, 141]);
    for (const p of neu) expect(p.erwartet.length).toBeGreaterThan(40);
  });
});
