import { describe, expect, it } from 'vitest';
import type { Workspace } from './types';
import * as W from './workspace';
import * as Ps from './projectSearch';
import { addSampleProject, SAMPLE_PROJECT } from './sampleProject';
import { createNote, titleOf } from './notes';
import { rankHits } from './searchRank';

// V181 (F-141/F-118, Doc „Projekte in der Suche“, Option B, S1–S10)
const cg = (): Workspace => addSampleProject(W.defaultWorkspace(), Date.UTC(2026, 10, 29));

describe('V181: Projekte in der Suche', () => {
  it('findet das Projekt über Name, PSP-Präfix und Steckbrief-Ziel', () => {
    const ws = cg();
    const p = ws.projects!.find((x) => x.id === SAMPLE_PROJECT)!;
    const hits = Ps.searchProjects(ws, p.name.slice(0, 6));
    expect(hits[0]).toMatchObject({ kind: 'project', project: { id: SAMPLE_PROJECT } });
    expect(Ps.targetOf(ws, hits[0])).toEqual({ project: SAMPLE_PROJECT });
    expect(Ps.searchProjects(ws, '')).toEqual([]);
  });

  it('Vorgang mit PSP-Code (S4), Ziel ist die PSP-Zeile; Suche auch über den Code', () => {
    const ws = cg();
    const p = ws.projects!.find((x) => x.id === SAMPLE_PROJECT)!;
    const codes = Ps.pspCodes(ws, p);
    const [id, code] = [...codes.entries()].find(([, c]) => c.split('.').length >= 3)!;
    const note = ws.notes!.find((n) => n.id === id)!;
    const byTitle = Ps.searchProjects(ws, titleOf(note)).find((h) => h.kind === 'task' && h.note.id === id);
    expect(byTitle).toMatchObject({ kind: 'task', code });
    expect(Ps.targetOf(ws, byTitle!)).toEqual({ project: SAMPLE_PROJECT, view: 'psp', note: id });
    expect(Ps.searchProjects(ws, code).some((h) => h.kind === 'task' && h.note.id === id)).toBe(true);
  });

  it('Register-Einträge: Risiko → Risiken, Chance heißt „Chance“; Formulare und Ansichten nach Name und Kapitel (S2)', () => {
    const ws = cg();
    const r = Ps.searchProjects(ws, 'Lackieranlagen gesetzlichen').find((h) => h.kind === 'entry')!;
    expect(r).toBeTruthy();
    expect(Ps.targetOf(ws, r)).toEqual({ project: SAMPLE_PROJECT, view: 'risks', note: 'cg-r2' });
    const ch = ws.notes!.find((n) => n.id === 'cg-ch1')!;
    expect(Ps.entryKindOf(ch)).toBe('Chance');
    const f = Ps.searchProjects(ws, '17.1').find((h) => h.kind === 'form')!;
    expect(f).toMatchObject({ kind: 'form', id: Ps.ABBREV_FORM });
    expect(Ps.targetOf(ws, f)).toEqual({ project: SAMPLE_PROJECT, form: Ps.ABBREV_FORM });
    const v = Ps.searchProjects(ws, 'Netzplan').find((h) => h.kind === 'form' && h.view === 'net')!;
    expect(Ps.targetOf(ws, v)).toEqual({ project: SAMPLE_PROJECT, view: 'net' });
  });

  it('Abkürzungen (S9): eigene Zeilen je Bedeutung, Grundliste nur bei einem Projekt bzw. Begrenzung', () => {
    const ws = cg();
    const ag = Ps.searchProjects(ws, 'ag').filter((h) => h.kind === 'abbrev');
    expect(ag.map((h) => h.kind === 'abbrev' && h.meaning).sort()).toEqual(['Arbeitgeber-Anteil', 'Auftraggeber']);
    expect(Ps.targetOf(ws, ag[0])).toMatchObject({ form: Ps.ABBREV_FORM, row: (ag[0] as { row?: string }).row });
    expect((ag[0] as { row?: string }).row).toBeTruthy();
    // „EW“ steht nur in der Grundliste
    const pb = Ps.searchProjects(ws, 'EW', { scope: SAMPLE_PROJECT }).filter((h) => h.kind === 'abbrev');
    expect(pb).toHaveLength(1);
    expect(Ps.targetOf(ws, pb[0])).toEqual({ project: SAMPLE_PROJECT, form: Ps.ABBREV_FORM, code: 'EW' });
    // zwei Wörter: keine Kürzel
    expect(Ps.searchProjects(ws, 'ag fit').some((h) => h.kind === 'abbrev')).toBe(false);
  });

  it('Begrenzung (S6): nur das gezeigte Projekt mit Unterprojekten; abgeschlossene stehen unten (S8)', () => {
    let ws = cg();
    ws = { ...ws, projects: [...ws.projects!, { id: 'pa', name: 'Alpha Lack', created: 1, changed: 1 }, { id: 'pb', name: 'Beta Lack', parent: 'pa', created: 1, changed: 1 }, { id: 'pc', name: 'Gamma Lack', state: 'done', created: 1, changed: 1 }] };
    const one = createNote(ws, { title: 'Lack bestellen', project: 'pc' }, { id: 'n-c' });
    ws = one.ws;
    expect(Ps.projectFamily(ws, 'pa').map((p) => p.id)).toEqual(['pa', 'pb']);
    const scoped = Ps.searchProjects(ws, 'Lack', { scope: 'pa' });
    expect(new Set(scoped.map((h) => h.project.id))).toEqual(new Set(['pa', 'pb']));
    const all = Ps.searchProjects(ws, 'Lack');
    const ended = all.filter((h) => h.project.id === 'pc');
    expect(ended.length).toBeGreaterThan(0);
    expect(all.indexOf(ended[0])).toBeGreaterThan(all.findIndex((h) => h.project.id === 'pa'));
    expect(ended.every(Ps.lateHit)).toBe(true);
    // in der Rangfolge: gleich passender, „später“ Treffer hinter dem anderen
    const ranked = rankHits(
      [
        { kind: 'project' as const, title: 'Gamma Lack', late: true },
        { kind: 'project' as const, title: 'Alpha Lack' },
      ],
      'lack',
    );
    expect(ranked[0].title).toBe('Alpha Lack');
  });
});
