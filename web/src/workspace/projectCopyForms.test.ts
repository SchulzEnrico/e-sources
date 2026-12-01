import { describe, expect, it } from 'vitest';
import type { Decision, Note, Project, Workspace } from './types';
import * as W from './workspace';
import * as Pj from './projects';
import * as Pf from './projectCopyForms';
import { parseProjectGpm } from './gpm';

const note = (id: string, extra: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 1, ...extra }) as Note;
const pj = (ws: Workspace, id: string): Project => ws.projects!.find((p) => p.id === id)!;
const patch = (ws: Workspace, id: string, x: Partial<Project>): Workspace => ({ ...ws, projects: ws.projects!.map((p) => (p.id === id ? { ...p, ...x } : p)) });

function setup(): { ws: Workspace; alt: string; neu: string } {
  let ws = { ...W.defaultWorkspace(), notes: [] } as Workspace;
  const a = Pj.addProject(ws, 'Alt', { start: '2026-11-30' })!;
  const b = Pj.addProject(a.ws, 'Neu', { start: '2027-01-04' })!;
  ws = patch(b.ws, a.id, {
    goals: [{ id: 'g1', text: 'Kunden gewinnen' }, { id: 'g2', text: 'Umsatz +10 %', parent: 'g1' }, { id: 'g3', text: 'Kein Umbau', kind: 'non' }],
    conflicts: [{ id: 'k1', a: 'g1', b: 'g2', text: 'Zeit' }],
    docs: [{ id: 'd1', title: 'Pflichtenheft', state: 'released', version: '2.0', date: '2026-11-01', owner: 'x' }],
    brief: { goal: 'Ein Werkzeug bauen', approach: 'agil' },
    charter: { no: 'Z-1', client: 'Hanse', benefit: 'Weniger Suchen' },
    texts: { k5: 'Rückblick Alt' },
    forms: { extra: { f1: [{ id: 'cf', name: 'Quelle', type: 'text' } as never] }, values: { d1: { cf: 'Archiv' } } },
    reports: [{ id: 'r1', date: '2026-11-15' } as never],
  });
  ws = patch(ws, b.id, { brief: { goal: 'Neu starten' }, charter: { client: 'Eigen' }, texts: { k5: 'Rückblick Neu' } });
  ws = {
    ...ws,
    notes: [
      note('t1', { project: a.id, title: 'Planung', state: 'done' }),
      note('t2', { project: a.id, parent: 't1', title: 'Ziele klären', after: [{ id: 'x', rel: 'EA' }] }),
      note('x', { project: a.id, title: 'Außen', after: [{ id: 't2', rel: 'EA' }] }),
      note('r', { project: a.id, title: 'Lieferverzug', type: 'risk' } as Partial<Note>),
      note('n1', { project: b.id, title: 'Start' }),
    ],
  } as Workspace;
  return { ws, alt: a.id, neu: b.id };
}

describe('F-260 Schritt 1 Rest: Formulare, Steckbrief, Entscheidungen (V246)', () => {
  it('kopiert Formularzeilen mit Herkunft, eigenen Feldern und Zurücksetzen nach ZP4; Rückgängig nimmt alles heraus', () => {
    const { ws, alt, neu } = setup();
    let i = 0;
    const r = Pf.copyRows(ws, alt, { id: 'f1', source: 'docs' }, ['d1'], neu, { now: 9, makeId: () => `c${++i}`, hasForm: () => false })!;
    expect(r.list).toBe('docs');
    expect(r.formAdded).toBe(true);
    const p = pj(r.ws, neu);
    expect(p.docs).toEqual([{ id: 'c1', title: 'Pflichtenheft', owner: 'x' }]);
    expect(p.copied?.c1).toEqual({ project: alt, name: 'Alt', at: 9, note: 'd1' });
    expect(p.forms?.extra?.f1?.[0].id).toBe('cf');
    expect(p.forms?.values?.c1).toEqual({ cf: 'Archiv' });
    // Herkunft übersteht das Laden
    expect(parseProjectGpm(p as unknown as Record<string, unknown>).copied?.c1.name).toBe('Alt');
    const u = pj(Pf.undoRows(r.ws, neu, r), neu);
    expect(u.docs).toBeUndefined();
    expect(u.copied).toBeUndefined();
    expect(u.forms?.values?.c1).toBeUndefined();
    // Ziele samt Ober-Ziel, Konflikt nur mit beiden Zielen
    let j = 0;
    const g = Pf.copyRows(ws, alt, { id: 'f2', source: 'goals' }, ['g1', 'g2'], neu, { makeId: () => `g${++j}` })!;
    expect(pj(g.ws, neu).goals).toEqual([{ id: 'g1', text: 'Kunden gewinnen' }, { id: 'g2', text: 'Umsatz +10 %', parent: 'g1' }].map((x, k) => ({ ...x, id: `g${k + 1}` })));
    expect(Pf.copyRows(ws, alt, { id: 'f3', source: 'conflicts' }, ['k1'], neu)).toBeNull();
    // Vorgänge und Risiken über copyTasks; Berichte nicht übernehmbar
    expect(Pf.copyRows(ws, alt, { id: 'f4', source: 'risks' }, ['r'], neu)!.ids).toHaveLength(1);
    expect(Pf.canCopyRows({ source: 'reports' })).toBe(false);
    expect(Pf.copyRows(ws, alt, { id: 'f5', source: 'reports' }, ['r1'], neu)).toBeNull();
  });

  it('ganzes Formular ersetzen oder anhängen, Kapiteltext und Steckbrief anhängen', () => {
    const { ws, alt, neu } = setup();
    const base = patch(ws, neu, { goals: [{ id: 'z', text: 'Altes Ziel' }, { id: 'z2', text: 'Nicht', kind: 'non' }] });
    const rep = Pf.copyForm(base, alt, { id: 'f', source: 'goals', filter: 'perf,social' }, ['g1', 'g2'], neu, 'replace')!;
    const texts = pj(rep.ws, neu).goals!.map((g) => g.text);
    expect(texts).toEqual(['Nicht', 'Kunden gewinnen', 'Umsatz +10 %']);
    expect(pj(Pf.restoreKeys(rep.ws, neu, rep.before, rep.keys), neu).goals).toEqual(pj(base, neu).goals);
    const app = Pf.copyForm(base, alt, { id: 'f', source: 'goals' }, ['g1'], neu, 'append')!;
    expect(pj(app.ws, neu).goals).toHaveLength(3);
    const t = Pf.copyForm(ws, alt, { id: 'k5', source: 'texts' }, [], neu, 'append')!;
    expect(pj(t.ws, neu).texts?.k5).toBe('Rückblick Neu\n\nRückblick Alt');
    expect(pj(Pf.copyForm(ws, alt, { id: 'k5', source: 'texts' }, [], neu, 'replace')!.ws, neu).texts?.k5).toBe('Rückblick Alt');
    const b = Pf.appendBrief(ws, alt, neu, 3)!;
    const p = pj(b.ws, neu);
    expect(p.brief).toEqual({ goal: 'Neu starten\n\nEin Werkzeug bauen', approach: 'agil' });
    expect(p.charter).toEqual({ client: 'Eigen', benefit: 'Weniger Suchen' }); // Projektnummer nie, kurzes Feld behalten
    expect([b.set, b.appended, b.kept]).toEqual([2, 1, 1]);
    expect(Pf.appendBrief(b.ws, alt, neu)).toBeNull(); // zweimal anhängen ändert nichts
  });

  it('Entscheidung ohne Bewertungen, Verschieben mit Zustand, neues Projekt aus Quelle, Vergleich', () => {
    const { ws, alt, neu } = setup();
    const d: Decision = { id: 'e1', title: 'Werkzeug', state: 'decided', at: 'x', projectId: alt, criteria: [{ id: 'k', name: 'Preis', weight: 100 }], options: [{ id: 'o', name: 'A', fails: ['k'] }], scores: [{ c: 'k', o: 'o', v: 7 } as never], chosen: 'o', locked: true };
    const c = Pf.copyDecision({ ...ws, decisions: [d] }, 'e1', neu, { makeId: () => 'e2' })!;
    const e2 = c.ws.decisions!.find((x) => x.id === 'e2')!;
    expect(e2).toMatchObject({ state: 'draft', projectId: neu, criteria: [{ id: 'k', name: 'Preis', weight: 100 }], options: [{ id: 'o', name: 'A' }] });
    expect(e2.scores ?? e2.chosen ?? e2.locked).toBeUndefined();
    const m = Pf.moveTasks(ws, ['t1'], neu, { now: 4 })!;
    expect(m.ids).toEqual(['t1', 't2']);
    expect(m.dropped).toBe(2); // t2 → x und x → t2
    const t1 = m.ws.notes!.find((n) => n.id === 't1')!;
    expect([t1.project, t1.state]).toEqual([neu, 'done']);
    expect(m.ws.notes!.find((n) => n.id === 't2')!.parent).toBe('t1');
    expect(m.ws.notes).toHaveLength(ws.notes!.length);
    expect(pj(m.ws, alt).order?.['']?.includes('t1') ?? false).toBe(false);
    expect(pj(m.ws, neu).order?.['']).toEqual(['n1', 't1']);
    let k = 0;
    const f = Pf.projectFrom(ws, alt, 'Alt 2', { now: 7, makeId: () => `p${++k}` })!;
    const np = pj(f.ws, f.id);
    expect(np).toMatchObject({ name: 'Alt 2', state: 'planned', brief: { goal: 'Ein Werkzeug bauen' } });
    expect(np.charter?.no).toBeUndefined();
    expect(np.reports).toBeUndefined();
    expect(np.docs?.[0]).toMatchObject({ title: 'Pflichtenheft' });
    expect(np.docs?.[0].state).toBeUndefined();
    expect(np.conflicts?.[0].a).toBe(np.goals?.[0].id);
    expect(np.forms?.values?.[np.docs![0].id]).toEqual({ cf: 'Archiv' });
    expect(f.ws.notes!.filter((n) => n.project === f.id).map((n) => n.title).sort()).toEqual(['Außen', 'Lieferverzug', 'Planung', 'Ziele klären']);
    const both = patch(f.ws, f.id, { docs: [{ id: 'q', title: 'pflichtenheft', version: '3.0' }, { id: 'q2', title: 'Neu' }] });
    const cmp = Pf.compareRows(both, alt, f.id, { source: 'docs' })!;
    expect(cmp.a.get('d1')).toEqual({ mark: 'diff', other: 'q', diff: { version: '3.0', state: '', date: '', owner: '' } });
    expect(cmp.onlyB).toEqual(['q2']);
  });
});
