import { describe, expect, it } from 'vitest';
import * as Cm from './comments';
import * as Ps from './persons';
import * as Mb from './mailbox';
import { createNote, noteById, setState } from './notes';
import { defaultWorkspace } from './workspace';

const mk = () => {
  let ws = defaultWorkspace();
  ws = { ...ws, profile: { ...(ws.profile ?? {}), name: 'Enrico' } } as any;
  ws = createNote(ws, { title: '1. Starttour beim ersten Start' }, { id: 'pruef-1' }).ws;
  ws = Ps.addPerson(ws, 'Enrico', 'person', { me: true })!.ws;
  ws = Cm.addComment(ws, 'pruef-1', '@Claude Tour läuft. Aufgabe kann abgeschlossen werden', { by: 'Enrico', cid: 'k1', now: 1000 })!.ws;
  return ws;
};
const box = (a: Record<string, unknown>) => ({ von: 'Claude', antworten: [{ id: 'v309-1', aufgabe: 'pruef-1', kommentar: 'k1', text: '@Enrico Abgehakt.', erledigt: true, ...a }] });

describe('V309 Claude hakt aus dem Briefkasten ab', () => {
  it('„abhaken: true“ wird gelesen, ohne Feld nicht', () => {
    const ws = mk();
    const c = Ps.claudeOf(ws);
    expect(Mb.parseReplies(ws, box({ abhaken: true }), c)[0].check).toBe(true);
    expect(Mb.parseReplies(ws, box({}), c)[0].check).toBeUndefined();
    expect(Mb.parseReplies(ws, box({ abhaken: 'ja' }), c)[0].check).toBeUndefined();
  });
  it('Antwort mit „abhaken“ setzt die Aufgabe auf erledigt und erledigt den Kommentar', () => {
    const ws = mk();
    const c = Ps.claudeOf(ws);
    const out = Mb.applyReplies(ws, Mb.parseReplies(ws, box({ abhaken: true }), c), 5000).ws;
    expect(noteById(out, 'pruef-1')!.state).toBe('done');
    expect(Mb.outboxFor(out, c, 'V309', 6000).offen).toHaveLength(0);
  });
  it('ohne „abhaken“ bleibt die Aufgabe offen', () => {
    const ws = mk();
    const out = Mb.applyReplies(ws, Mb.parseReplies(ws, box({}), Ps.claudeOf(ws)), 5000).ws;
    expect(noteById(out, 'pruef-1')!.state).not.toBe('done');
  });
  it('nur einmal: hakt Enrico wieder auf, hakt dieselbe Antwort nicht erneut ab', () => {
    const ws = mk();
    const r = Mb.parseReplies(ws, box({ abhaken: true }), Ps.claudeOf(ws));
    let out = Mb.applyReplies(ws, r, 5000).ws;
    out = setState(out, 'pruef-1', 'open');
    out = Mb.applyReplies(out, r, 7000).ws;
    expect(noteById(out, 'pruef-1')!.state).toBe('open');
  });
  it('checkTask lässt Erledigtes unverändert', () => {
    const ws = setState(mk(), 'pruef-1', 'done');
    expect(Mb.checkTask(ws, 'pruef-1', 'Claude')).toBe(ws);
  });
  it('der Hinweis im Briefkasten nennt „abhaken“', () => {
    const ws = mk();
    expect(Mb.outboxFor(ws, Ps.claudeOf(ws), 'V309').hinweis).toContain('"abhaken"');
  });
});

import { parsePruefSeen, unionPruefSeen, seedPruefliste, markPruefGone, PRUEF_REV } from './pruefliste';
import { parseWorkspace } from './storage';
import { mergeStale } from './staleMerge';
import { PART_OF } from './transferParts';

describe('V309 Prüflisten-Merker im Arbeitsstand (Vorschlag b)', () => {
  it('liest nur Brauchbares', () => {
    expect(parsePruefSeen(null)).toBeNull();
    expect(parsePruefSeen([1, 2])).toBeNull();
    expect(parsePruefSeen({ view: true, nrs: [3, 1, 'x', 1, -2], rev: 6 })).toEqual({ view: true, nrs: [1, 3], rev: 6 });
  });
  it('vereinigt zwei Merker: angelegt bleibt angelegt, kleinerer Textstand', () => {
    expect(unionPruefSeen({ view: true, nrs: [1, 2], rev: 6 }, { view: false, nrs: [2, 5], rev: 5, again: [142] })).toEqual({ view: true, nrs: [1, 2, 5], rev: 5, again: [142] });
    expect(unionPruefSeen(null, { view: true, nrs: [4] })).toEqual({ view: true, nrs: [4] });
    expect(unionPruefSeen(null, null)).toBeNull();
  });
  it('parseWorkspace behält den Merker', () => {
    const ws = { ...defaultWorkspace(), pruef: { view: true, nrs: [1, 2, 3], rev: PRUEF_REV } };
    expect(parseWorkspace(JSON.parse(JSON.stringify(ws)))!.pruef).toEqual({ view: true, nrs: [1, 2, 3], rev: PRUEF_REV });
  });
  it('Abgleich zweier Fenster vereinigt die Merker', () => {
    const base = defaultWorkspace();
    const mine = { ...base, pruef: { view: true, nrs: [1, 2] } };
    const theirs = { ...base, pruef: { view: true, nrs: [1, 3] } };
    expect(mergeStale(base, mine, theirs).pruef!.nrs).toEqual([1, 2, 3]);
  });
  it('gehört beim Übertragen zu den Notizen', () => {
    expect(PART_OF.pruef).toBe('notes');
  });
  it('ein im Arbeitsstand gemerkter, gelöschter Punkt kommt auf einem neuen Gerät nicht wieder', () => {
    const ws = defaultWorkspace();
    const first = seedPruefliste(ws, { view: false, nrs: [] }, [{ nr: 1, titel: 'A', schritte: ['x'], erwartet: 'y' }, { nr: 2, titel: 'B', schritte: ['x'], erwartet: 'y' }]);
    // V329: gelöscht = mit Lösch-Vermerk am Stand; der Vermerk reist mit dem Arbeitsstand
    const gone = markPruefGone(first.ws, { ...first.ws, notes: (first.ws.notes ?? []).filter((n) => n.id !== 'pruef-2') });
    const again = seedPruefliste(gone, unionPruefSeen(gone.pruef, first.seen)!, [{ nr: 1, titel: 'A', schritte: ['x'], erwartet: 'y' }, { nr: 2, titel: 'B', schritte: ['x'], erwartet: 'y' }]);
    expect(again.added).toBe(0);
  });
});

import { updateNote } from './notes';

describe('V309 „@Claude“ im Notiztext erreicht Claude', () => {
  const mkT = (text: string) => updateNote(mk(), 'pruef-1', { text: `# 1. Starttour\n\n**Erwartet:** x\n\n${text}` });
  it('kleingeschrieben „@claude“ mit Bild steht im Briefkasten (Art „Notiztext“)', () => {
    const ws = mkT('@claude   Sieht so aus als ob das klappt…\n![Bild](data:image/png;base64,AAA)');
    const out = Mb.outboxFor(ws, Ps.claudeOf(ws), 'V309').offen.filter((o) => o.art === 'Notiztext');
    expect(out).toHaveLength(1);
    expect(out[0].kommentar.startsWith('text-')).toBe(true);
    expect(out[0].text).toContain('Sieht so aus als ob das klappt');
    expect(out[0].text).toContain('[Bild]');
    expect(out[0].text).not.toContain('base64');
  });
  it('Antwort mit dem Schlüssel erledigt den Absatz; geänderter Absatz kommt neu', () => {
    let ws = mkT('@Claude Bitte prüfen');
    const c = Ps.claudeOf(ws);
    const key = Mb.outboxFor(ws, c, 'V309').offen.find((o) => o.art === 'Notiztext')!.kommentar;
    ws = Mb.applyReplies(ws, Mb.parseReplies(ws, { von: 'Claude', antworten: [{ id: 't1', aufgabe: 'pruef-1', kommentar: key, text: '@Enrico Geprüft.', erledigt: true }] }, c)).ws;
    expect(Mb.outboxFor(ws, c, 'V309').offen.filter((o) => o.art === 'Notiztext')).toHaveLength(0);
    ws = updateNote(ws, 'pruef-1', { text: `${noteById(ws, 'pruef-1')!.text} Noch etwas.` });
    expect(Mb.outboxFor(ws, c, 'V309').offen.filter((o) => o.art === 'Notiztext')).toHaveLength(1);
  });
  it('ohne Erwähnung kein Eintrag; „@Enrico“ geht nicht an Claude', () => {
    const ws = mkT('Nur Text. @Enrico an mich');
    expect(Mb.outboxFor(ws, Ps.claudeOf(ws), 'V309').offen.filter((o) => o.art === 'Notiztext')).toHaveLength(0);
  });
  it('Absätze: Leerzeile trennt, Bilder werden „[Bild]“', () => {
    expect(Mb.textParagraphs('a\nb\n\n![x](y)  c')).toEqual(['a b', '[Bild] c']);
  });
});

import * as Fl from './flash';
describe('V309 keine Meldung länger als 2 Sekunden', () => {
  it('popupMs kappt auf 2 s', () => {
    expect(Fl.POPUP_MAX).toBe(2000);
    expect(Fl.popupMs(12000)).toBe(2000);
    expect(Fl.popupMs(800)).toBe(800);
    expect(Fl.popupMs(undefined)).toBe(2000);
    expect(Fl.popupMs(null)).toBe(2000);
  });
});

import * as Pl from './pruefliste';
describe('V309 Prüfpunkte 147–153', () => {
  it('stehen am Ende, mit Schritten und Erwartung', () => {
    const neu = Pl.PRUEFLISTE.slice(146, 153);
    expect(neu.map((p) => p.nr)).toEqual([147, 148, 149, 150, 151, 152, 153]);
    for (const p of neu) expect(p.schritte.length > 0 && p.erwartet.length > 10).toBe(true);
  });
});
