/** A539 (F-290): Ein Case in mehreren Spaces */
import { describe, expect, it } from 'vitest';
import { portalStore } from './a503.help';
import { deskSpaceOf, multiCaseOf, offFilter, spaceOfPanel, spaceOfProject } from './afterWork';
import { caseDesk } from './caseDeskId';
import { shareSpace, spacesOfCase } from './caseSpaces';
import { suggestCase } from './caseTime';
import { casesIn, parseCases, searchCases } from './cases';
import { mendRefs } from './mergeParts';
import type { Case, Workspace } from './types';
import { type Action, reducer } from './useWorkspace';

const { setup, base, bm, reread, merge } = portalStore;
const run = (w: Workspace, ...as: Action[]) => as.reduce(reducer, w);
const c = (w: Workspace, id = 'c') => w.scenarios.find((x) => x.id === id)!;
const at = (id: string, ...spaces: string[]): Action => ({ type: 'caseEdit', id, spaces });
/** Firma ist Arbeit, Kunden auch, Privat nicht */
const mit = (): Workspace => run(bm(base(), 4),
  { type: 'spaceAdd', id: 'f', name: 'Firma' }, { type: 'spaceAdd', id: 'k', name: 'Kunden' }, { type: 'spaceAdd', id: 'p', name: 'Privat' }, { type: 'spaceWork', id: 'f', work: true }, { type: 'spaceWork', id: 'k', work: true },
  { type: 'caseAdd', id: 'c', space: 'f', name: 'Mail' }, { type: 'caseAdd', id: 'd', space: 'p', name: 'Urlaub' },
  { type: 'portalSet', edit: { k: 'new', id: 's', name: 'Post' } }, { type: 'portalSet', edit: { k: 'sources', id: 's', ids: ['b0'] } }, { type: 'caseSet', caseId: 'c', set: 's', on: true } as Action);
const offen = (w: Workspace) => run(w, { type: 'caseOpen', caseId: 'c', setup, max: 4 });
const D = caseDesk('c');

describe('A539 Zuordnen', () => {
  it('mehrere, einer, keiner; der erste steht in `space`', () => {
    let w = run(mit(), at('c', 'f', 'p')); expect(c(w)).toMatchObject({ space: 'f', more: ['p'] }); expect(casesIn(w, 'f').map((x) => x.id)).toEqual(['c']); expect(casesIn(w, 'p').map((x) => x.id)).toEqual(['c', 'd']); expect(casesIn(w, '')).toEqual([]);
    w = run(w, at('c', 'p')); expect(c(w).space).toBe('p'); expect('more' in c(w)).toBe(false);
    w = run(w, at('c')); expect(c(w).space).toBe(''); expect(casesIn(w, '').map((x) => x.id)).toEqual(['c']);
  });
  it('Unbekanntes und Doppeltes fällt weg', () => expect(spacesOfCase(c(run(mit(), at('c', 'x', 'p', 'p', 'f'))))).toEqual(['p', 'f']));
  it('umbenennen und färben lässt die Spaces, der alte Weg setzt genau einen', () => { const w = run(mit(), at('c', 'f', 'p'), { type: 'caseEdit', id: 'c', name: 'Post', color: '#d3514a' }); expect(c(w)).toMatchObject({ name: 'Post', space: 'f', more: ['p'] }); expect(spacesOfCase(c(run(w, { type: 'caseEdit', id: 'c', space: 'k' })))).toEqual(['k']); });
  it('Name kommt in keinem gemeinsamen Space doppelt vor', () => { const w = run(mit(), { type: 'caseEdit', id: 'd', name: 'Mail' }); expect(c(w, 'd').name).toBe('Mail'); expect(c(run(w, at('c', 'f', 'p'))).name).toBe('Mail 2'); expect(shareSpace({ space: 'f', more: ['p'] }, { space: 'p' })).toBe(true); expect(shareSpace({ space: '' }, { space: 'p' })).toBe(false); expect(shareSpace({ space: '' }, { space: '' })).toBe(true); });
  it('übersteht Speichern und Laden', () => expect(c(reread(run(mit(), at('c', 'f', 'p'))))).toMatchObject({ space: 'f', more: ['p'] }));
  it('Lesen: fehlt der erste, rückt der nächste nach', () => expect(parseCases([{ id: 'c', name: 'Mail', space: 'weg', more: ['p', 3, 'p'] }], [{ id: 'p', name: 'Privat' }])).toEqual([{ id: 'c', name: 'Mail', space: 'p' }]));
  it('Suche findet ihn über jeden Space', () => { const w = run(mit(), at('c', 'f', 'p')); for (const q of ['mail firma', 'mail privat']) expect(searchCases(w, q)).toMatchObject([{ c: { id: 'c' }, spaces: [{ id: 'f' }, { id: 'p' }] }]); });
});
describe('A539 Space löschen', () => {
  it('der Case bleibt in den übrigen', () => { const w = run(mit(), at('c', 'f', 'k', 'p'), { type: 'spaceDelete', id: 'f' }); expect(spacesOfCase(c(w))).toEqual(['k', 'p']); expect(spacesOfCase(c(run(w, { type: 'spaceDelete', id: 'p' }, { type: 'spaceDelete', id: 'k' })))).toEqual([]); });
});
describe('A539 Feierabend', () => {
  it('ruht nur, wenn alle seine Spaces Arbeit sind', () => {
    const w = offen(mit()); const ruht = (x: Workspace) => offFilter(x, Date.now())!.desk(D);
    const off = (x: Workspace) => run(x, { type: 'afterWork', off: true, now: Date.now() });
    expect(ruht(off(w))).toBe(true); expect(ruht(off(run(w, at('c', 'f', 'k'))))).toBe(true); expect(ruht(off(run(w, at('c', 'f', 'p'))))).toBe(false);
    // „Arbeit“ am Space nachträglich geändert: gilt sofort
    expect(ruht(off(run(w, at('c', 'f', 'p'), { type: 'spaceWork', id: 'p', work: true })))).toBe(true);
  });
  it('Desk und Portale des Case folgen dem Case', () => { const w = run(offen(mit()), at('c', 'f', 'p')); expect(deskSpaceOf(w, D)).toBe('p'); expect(multiCaseOf(w, D)?.id).toBe('c'); expect(spaceOfPanel(w, w.panels.find((p) => p.win === D)!)).toBe('p'); const x = run(w, at('c', 'f')); expect(multiCaseOf(x, D)).toBeUndefined(); expect(deskSpaceOf(x, D)).toBe('f'); });
  it('Projekt mit altem Verweis auf den Case', () => { const w = run(mit(), at('c', 'f', 'p')); w.projects = [{ id: 'q', name: 'Q', scope: 'c' }] as Workspace['projects']; expect(spaceOfProject(w, w.projects![0]!)).toBe('p'); });
  it('schlägt sich im Feierabend vor, wenn er auch privat ist', () => {
    const now = new Date(2026, 11, 28, 10, 0).getTime(); const w: Workspace = { ...mit() }; w.scenarios = w.scenarios.map((x): Case => (x.id === 'c' ? { ...x, when: { from: '09:00', to: '11:00', days: [0, 1, 2, 3, 4, 5, 6] } } : x));
    const off = (x: Workspace) => ({ space: (id: string | undefined) => !!x.spheres.find((s) => s.id === id)?.work }); expect(suggestCase(w, now, {}, off(w))).toBeNull(); const m = run(w, at('c', 'f', 'p')); expect(suggestCase(m, now, {}, off(m))?.id).toBe('c');
  });
});
describe('A539 Abgleich', () => {
  it('die Zuordnung kommt auf dem anderen Gerät an', () => { const w = mit(); expect(c(merge(w, w, run(w, at('c', 'f', 'p'))))).toMatchObject({ space: 'f', more: ['p'] }); });
  it('ein gelöschter weiterer Space kommt durch den Case nicht wieder', () => {
    // Gerät bis A538 hat „Privat“ gelöscht, ohne `more` zu kennen
    const w = run(mit(), at('c', 'f', 'p')); const out = { ...w, spheres: w.spheres.filter((x) => x.id !== 'p'), scenarios: w.scenarios.filter((x) => x.id === 'c') } as unknown as Record<string, unknown>;
    mendRefs(out as never, w, w, { spheres: { p: 1 } } as never); const m = out as unknown as Workspace; expect(m.spheres.map((x) => x.id)).toEqual(['f', 'k']); expect(spacesOfCase(c(m))).toEqual(['f']);
  });
});
