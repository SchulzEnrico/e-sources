import { describe, expect, it } from 'vitest';
import type { Note, NoteView, Project, Workspace } from './types';
import * as W from './workspace';
import * as Pj from './projects';
import * as Pr from './projectCopyRun';
import { projectBoards } from './projectKanban';
import * as Dc from './docs';

const note = (id: string, extra: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 1, ...extra }) as Note;
const pj = (ws: Workspace, id: string): Project => ws.projects!.find((p) => p.id === id)!;
const patch = (ws: Workspace, id: string, x: Partial<Project>): Workspace => ({ ...ws, projects: ws.projects!.map((p) => (p.id === id ? { ...p, ...x } : p)) });
const ids = () => { let i = 0; return () => `k${++i}`; };

function setup(): { ws: Workspace; alt: string; neu: string } {
  let ws = { ...W.defaultWorkspace(), notes: [] } as Workspace;
  const a = Pj.addProject(ws, 'Alt', { start: '2026-11-30' })!;
  const b = Pj.addProject(a.ws, 'Neu', { start: '2027-01-04' })!;
  ws = patch(b.ws, a.id, {
    end: '2026-12-31',
    layout: { accent: '#123456' } as Project['layout'],
    calendar: { region: 'HH' } as Project['calendar'],
    roles: [{ id: 'r1', name: 'Projektleitung', person: 'p1' }, { id: 'r2', name: 'Auftraggeber' }],
  } as Partial<Project>);
  const board: NoteView = {
    id: 'b1', kind: 'kanban', name: 'Alt', ids: [], owner: { kind: 'project', id: a.id }, review: true,
    cols: [
      { id: 'c1', name: 'Offen', ids: ['t1'], state: 'open', color: 'green' },
      { id: 'c2', name: 'Test', ids: [], state: 'review', wip: 3 },
      { id: 'c3', name: 'Fertig', ids: [], state: 'done' },
    ],
    fields: [{ id: 'f1', name: 'Kunde', type: 'list', options: [{ id: 'o1', name: 'A' }] }],
  };
  ws = {
    ...ws,
    noteViews: [...(ws.noteViews ?? []), board],
    docs: [{ id: 'doc1', name: 'Pflichtenheft.docx', kind: 'word', at: '2026-11-01', project: a.id }],
    notes: [
      note('t1', { project: a.id, title: 'Planung', use: [{ person: 'p1', hours: 8 }, { person: 'p2', hours: 4 }] }),
      note('t2', { project: a.id, title: 'Bau', assignee: 'p1', effort: { plan: 20 } } as Partial<Note>),
      note('t3', { project: a.id, title: 'Nur alt', assignee: 'p1' }),
      note('n1', { project: b.id, title: 'planung' }),
      note('n2', { project: b.id, title: 'Bau', assignee: 'p9', effort: { plan: 10 } } as Partial<Note>),
    ],
  } as Workspace;
  return { ws, alt: a.id, neu: b.id };
}

describe('F-260 Schritt 3 Rest: Kanban, Layout, Einsatz, Dokument, neues Projekt (V251)', () => {
  it('prüft die neuen Arten', () => {
    expect(Pr.isCopyPayload({ kind: 'board', from: 'p' })).toBe(true);
    expect(Pr.isCopyPayload({ kind: 'setup', part: 'layout', from: 'p' })).toBe(true);
    expect(Pr.isCopyPayload({ kind: 'setup', part: 'farbe', from: 'p' })).toBe(false);
    expect(Pr.isCopyPayload({ kind: 'staff', ids: ['p1'], from: 'p' })).toBe(true);
    expect(Pr.isCopyPayload({ kind: 'project', name: 'X', from: 'p' })).toBe(true);
    expect(Pr.isCopyPayload({ kind: 'project', from: 'p' })).toBe(false);
  });

  it('Kanban-Aufbau: neues Board ohne Karten der Quelle, Vorgänge des Ziels einsortiert; Rückgängig nimmt es heraus', () => {
    const { ws, alt, neu } = setup();
    const r = Pr.runCopy(ws, { kind: 'board', from: alt }, neu, { now: 5, makeId: ids() })!;
    expect(r.info).toMatchObject({ kind: 'board', made: true, count: 3, cards: 2 });
    const b = projectBoards(r.ws, neu)[0];
    expect(b.cols!.map((c) => [c.name, c.state, c.wip, c.color])).toEqual([['Offen', 'open', undefined, 'green'], ['Test', 'review', 3, undefined], ['Fertig', 'done', undefined, undefined]]);
    expect(b.cols!.flatMap((c) => c.ids).sort()).toEqual(['n1', 'n2']);
    expect(b.review).toBe(true);
    expect(b.fields![0]).toMatchObject({ name: 'Kunde' });
    expect(b.fields![0].id).not.toBe('f1');
    const back = Pr.revertCopy(r.ws, Pr.copyUndoOf(ws, r.ws));
    expect(projectBoards(back, neu)).toEqual([]);
  });

  it('Kanban-Aufbau auf ein vorhandenes Board: gleiche Namen angeglichen, fehlende leer dazu, Karten bleiben', () => {
    const { ws, alt, neu } = setup();
    const own: NoteView = { id: 'b2', kind: 'kanban', name: 'Neu', ids: [], owner: { kind: 'project', id: neu }, cols: [{ id: 'x1', name: 'offen', ids: ['n1'] }] };
    const w = { ...ws, noteViews: [...ws.noteViews!, own] };
    const r = Pr.runCopy(w, { kind: 'board', from: alt }, neu, { makeId: ids() })!;
    expect(r.info).toMatchObject({ made: false, count: 2, matched: 1 });
    const b = projectBoards(r.ws, neu)[0];
    expect(b.cols!.map((c) => c.name)).toEqual(['offen', 'Test', 'Fertig']);
    expect(b.cols![0]).toMatchObject({ id: 'x1', ids: ['n1'], color: 'green', state: 'open' });
    const back = Pr.revertCopy(r.ws, Pr.copyUndoOf(w, r.ws));
    expect(projectBoards(back, neu)[0]).toEqual(own);
  });

  it('Layout und Kalender „Wie in „Quelle““; gleich = nichts zu tun; Rückgängig', () => {
    const { ws, alt, neu } = setup();
    const r = Pr.runCopy(ws, { kind: 'setup', part: 'layout', from: alt }, neu, { now: 7 })!;
    expect(pj(r.ws, neu).layout).toEqual({ accent: '#123456' });
    expect(Pr.runCopy(r.ws, { kind: 'setup', part: 'layout', from: alt }, neu)).toBeNull();
    const c = Pr.runCopy(ws, { kind: 'setup', part: 'calendar', from: alt }, neu)!;
    expect(pj(c.ws, neu).calendar).toEqual({ region: 'HH' });
    const back = Pr.revertCopy(r.ws, Pr.copyUndoOf(ws, r.ws));
    expect(pj(back, neu).layout).toBeUndefined();
  });

  it('Einsatz: gleichnamige Vorgänge mit Plan-Stunden, Rolle ohne Person, fehlende gezählt', () => {
    const { ws, alt, neu } = setup();
    const r = Pr.runCopy(ws, { kind: 'staff', ids: ['p1'], from: alt }, neu, { now: 9 })!;
    expect(r.info).toMatchObject({ kind: 'staff', count: 2, roles: 1, missing: 1 });
    const n = (id: string) => r.ws.notes!.find((x) => x.id === id)!;
    expect(n('n1').assignee).toBe('p1');
    expect(n('n2').use).toEqual([{ person: 'p9', hours: 10 }, { person: 'p1', hours: 20 }]);
    expect(Pj.rolesOf(pj(r.ws, neu)).find((x) => x.name === 'Projektleitung')!.person).toBe('p1');
    // zweimal ändert nichts mehr
    expect(Pr.runCopy(r.ws, { kind: 'staff', ids: ['p1'], from: alt }, neu)).toBeNull();
    const back = Pr.revertCopy(r.ws, Pr.copyUndoOf(ws, r.ws));
    expect(back.notes).toEqual(ws.notes);
    expect(pj(back, neu).roles).toBeUndefined();
  });

  it('Dokument: Verknüpfung an einem Vorgang des Ziels (dasselbe Dokument), sonst nichts', () => {
    const { ws, alt, neu } = setup();
    expect(Pr.runCopy(ws, { kind: 'doc', ids: ['doc1'], from: alt }, neu)).toBeNull();
    expect(Pr.runCopy(ws, { kind: 'doc', ids: ['doc1'], from: alt }, neu, { after: 't1' })).toBeNull();
    const r = Pr.runCopy(ws, { kind: 'doc', ids: ['doc1'], from: alt }, neu, { after: 'n1' })!;
    expect(r.ws.notes!.find((x) => x.id === 'n1')!.attach).toEqual([{ kind: 'doc', ref: 'doc1', name: 'Pflichtenheft.docx' }]);
    expect(r.ws.docs).toEqual(ws.docs);
  });

  it('V253: Dokument „Als Kopie“ – eigenes Dokument des Ziels mit Herkunft, ersetzt die Verknüpfung; Rückgängig nimmt es heraus', () => {
    const { ws, alt, neu } = setup();
    const w0 = { ...ws, docs: [{ ...ws.docs![0], ver: [{ at: '2026-11-02' }], saved: '2026-11-03' }] } as Workspace;
    expect(Pr.runCopy(w0, { kind: 'doc', ids: ['doc1'], from: alt, copy: true }, neu)).toBeNull();
    const linked = Pr.runCopy(w0, { kind: 'doc', ids: ['doc1'], from: alt }, neu, { after: 'n1' })!.ws;
    const r = Pr.runCopy(linked, { kind: 'doc', ids: ['doc1'], from: alt, copy: true }, neu, { after: 'n1', now: Date.UTC(2026, 11, 2), makeId: ids(), by: 'Enrico' })!;
    expect(r.info).toMatchObject({ kind: 'doc', count: 1, copy: true, pairs: [['doc1', 'k1']] });
    const c = r.ws.docs!.find((d) => d.id === 'k1')!;
    expect(c).toMatchObject({ name: 'Pflichtenheft.docx', kind: 'word', project: neu, task: 'n1', by: 'Enrico', copiedFrom: { doc: 'doc1', name: 'Pflichtenheft.docx', project: alt, at: '2026-12-02T00:00:00.000Z' } });
    expect(c.ver).toBeUndefined();
    expect(c.saved).toBeUndefined();
    // Original bleibt unverändert, am Vorgang hängt jetzt die Kopie statt der Verknüpfung
    expect(r.ws.docs!.find((d) => d.id === 'doc1')).toEqual(w0.docs![0]);
    expect(r.ws.notes!.find((x) => x.id === 'n1')!.attach).toEqual([{ kind: 'doc', ref: 'k1', name: 'Pflichtenheft.docx' }]);
    expect(Pr.isCopyPayload({ kind: 'doc', ids: ['doc1'], from: alt, copy: true })).toBe(true);
    expect(Pr.isCopyPayload({ kind: 'doc', ids: ['doc1'], from: alt, copy: 'ja' })).toBe(false);
    const u = Pr.copyUndoOf(linked, r.ws);
    expect(u.docs).toEqual(['k1']);
    const back = Pr.revertCopy(r.ws, u);
    expect(back.docs).toEqual(linked.docs);
    expect(back.notes!.find((x) => x.id === 'n1')!.attach).toEqual([{ kind: 'doc', ref: 'doc1', name: 'Pflichtenheft.docx' }]);
    // Herkunft übersteht Speichern und Laden
    expect(Dc.parseDocs(JSON.parse(JSON.stringify(r.ws.docs))).find((d) => d.id === 'k1')!.copiedFrom).toEqual(c.copiedFrom);
  });

  it('Neues Projekt aus „Alt“: geplant, Termine relativ zum neuen Start, Rückgängig entfernt es', () => {
    const { ws, alt } = setup();
    const r = Pr.runCopy(ws, { kind: 'project', from: alt, name: 'Alt 2', start: '2027-03-01' }, '', { now: 3, makeId: ids() })!;
    const p = pj(r.ws, r.info.project!);
    expect(p).toMatchObject({ name: 'Alt 2', state: 'planned', start: '2027-03-01', end: '2027-04-01' });
    expect(r.ws.notes!.filter((n) => n.project === p.id).length).toBe(3);
    const back = Pr.revertCopy(r.ws, Pr.copyUndoOf(ws, r.ws));
    expect(back.projects!.length).toBe(ws.projects!.length);
    expect(back.notes!.length).toBe(ws.notes!.length);
  });

  it('V252: Neues Projekt aus … verschiebt auch Phasen (und verbliebene Stichtage) um den Abstand der Starttermine', () => {
    const { ws, alt } = setup();
    const w0 = patch({ ...ws, notes: ws.notes!.map((n) => (n.id === 't2' ? { ...n, due: '2026-12-10' } : n)) }, alt, { phases: [{ id: 'ph1', name: 'Konzept', start: '2026-11-30', end: '2026-12-11' }] } as Partial<Project>);
    const r = Pr.runCopy(w0, { kind: 'project', name: 'Kopie', start: '2027-01-04', from: alt }, '', { now: 5, makeId: ids() })!;
    const np = r.ws.projects!.find((p) => p.name === 'Kopie')!;
    expect(np.start).toBe('2027-01-04');
    expect(np.phases![0]).toMatchObject({ start: '2027-01-04', end: '2027-01-15' });
    // Stichtage fallen beim Kopieren als feste Termine weg (ZP4) – verschoben wird, was übrig bleibt
    expect(r.ws.notes!.filter((n) => n.project === np.id).every((n) => !n.due || n.due >= '2027-01-04')).toBe(true);
  });
});
