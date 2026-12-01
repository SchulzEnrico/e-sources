import { describe, expect, it } from 'vitest';
import type { Decision, Note, Workspace } from './types';
import * as W from './workspace';
import * as Pj from './projects';
import { compareBy, compareDecisions, compareSteer, ghostSlots, withGhosts } from './projectCompare';

const note = (id: string, extra: Partial<Note> = {}): Note => ({ id, title: id, text: '', state: 'open', trail: [], created: 1, changed: 1, ...extra }) as Note;
const r = (id: string, depth: number) => ({ id, depth });

describe('F-260 Schritt 4 Rest: Vergleich weiterer Listen, Leerzeilen an der passenden Stelle (V252)', () => {
  it('compareBy: gleich, anders mit Werten der anderen Seite, nur auf einer Seite; leere Werte zählen nicht', () => {
    const A = [{ id: 'a1', t: 'Eins', v: '1' }, { id: 'a2', t: 'Zwei', v: '' }, { id: 'a3', t: 'Nur A', v: '' }];
    const B = [{ id: 'b1', t: ' eins ', v: '2' }, { id: 'b2', t: 'zwei', v: ' ' }, { id: 'b3', t: 'Nur B', v: '' }];
    const c = compareBy(A, B, (x) => x.t, (x) => x.id, (x) => ({ v: x.v }));
    expect(c.a.get('a1')).toEqual({ mark: 'diff', other: 'b1', diff: { v: '2' } });
    expect(c.b.get('b1')!.diff).toEqual({ v: '1' });
    expect(c.a.get('a2')!.mark).toBe('same');
    expect(c.onlyA).toEqual(['a3']);
    expect(c.onlyB).toEqual(['b3']);
  });

  it('Risiken, Änderungen und Entscheidungen zweier Projekte', () => {
    let ws = { ...W.defaultWorkspace(), notes: [] } as Workspace;
    const a = Pj.addProject(ws, 'A')!;
    const b = Pj.addProject(a.ws, 'B')!;
    const dec = (id: string, project: string, crit: number): Decision => ({ id, title: 'Werkzeug', state: 'open', at: '2026-12-01', projectId: project, criteria: [{ id: 'k', name: 'Preis', weight: crit }], options: [{ id: 'o', name: 'X' }] }) as unknown as Decision;
    ws = {
      ...b.ws,
      notes: [
        note('r1', { project: a.id, type: 'risk', title: 'Lieferverzug', risk: { no: 1, p: 3, i: 4 } }),
        note('r2', { project: b.id, type: 'risk', title: 'Lieferverzug', risk: { no: 7, p: 3, i: 2 } }),
        note('r3', { project: b.id, type: 'risk', title: 'Ausfall', risk: { no: 8 } }),
        note('c1', { project: a.id, type: 'change', title: 'Mehr Seiten', change: { no: 1, days: 2 } }),
        note('c2', { project: b.id, type: 'change', title: 'mehr seiten', change: { no: 1, days: 2 } }),
      ],
      decisions: [dec('d1', a.id, 60), dec('d2', b.id, 40)],
    } as Workspace;
    const rk = compareSteer(ws, a.id, b.id, 'risk');
    expect(rk.a.get('r1')).toEqual({ mark: 'diff', other: 'r2', diff: { i: '2' } });
    expect(rk.onlyB).toEqual(['r3']);
    expect(compareSteer(ws, a.id, b.id, 'change').a.get('c1')!.mark).toBe('same');
    const d = compareDecisions(ws, a.id, b.id);
    expect(d.a.get('d1')!.diff).toEqual({ criteria: 'Preis (40 %)' });
  });

  it('ghostSlots: hinter dem Geschwister samt Zweig, als erstes Kind, ganz oben, Folgen ohne Gegenstück, zugeklappt unsichtbar', () => {
    // drüben: X (nur dort) · A · A1 · Y (nur dort, Kind von A) · B · Z (nur dort, hinter B) · Z1 (Kind von Z)
    const there = [r('x', 0), r('A', 0), r('A1', 1), r('y', 1), r('B', 0), r('z', 0), r('z1', 1)];
    const twin = new Map([['A', 'a'], ['A1', 'a1'], ['B', 'b']]);
    const only = new Set(['x', 'y', 'z', 'z1']);
    const here = [r('a', 0), r('a1', 1), r('a2', 1), r('b', 0), r('b1', 1)];
    const s = ghostSlots(here, there, twin, only);
    expect(s.get('')).toEqual([{ id: 'x', depth: 0 }]);
    expect(s.get('a1')).toEqual([{ id: 'y', depth: 1 }]);
    expect(s.get('b1')).toEqual([{ id: 'z', depth: 0 }, { id: 'z1', depth: 1 }]);
    const seq = withGhosts(here, s).map((e) => ('row' in e ? e.row.id : `·${e.ghost.id}`));
    expect(seq).toEqual(['·x', 'a', 'a1', '·y', 'a2', 'b', 'b1', '·z', '·z1']);
    // A zugeklappt: A1 hier unsichtbar – Y fällt weg, Z bleibt hinter B
    const shut = ghostSlots([r('a', 0), r('b', 0), r('b1', 1)], there, twin, only, new Set(['a']));
    expect(shut.has('a')).toBe(false);
    expect([...shut.values()].flat().map((g) => g.id)).toEqual(['x', 'z', 'z1']);
  });
});
