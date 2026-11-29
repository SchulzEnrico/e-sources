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
    expect(new Set(scoped.map((h) => h.project?.id))).toEqual(new Set(['pa', 'pb']));
    const all = Ps.searchProjects(ws, 'Lack');
    const ended = all.filter((h) => h.project?.id === 'pc');
    expect(ended.length).toBeGreaterThan(0);
    expect(all.indexOf(ended[0])).toBeGreaterThan(all.findIndex((h) => h.project?.id === 'pa'));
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

// V183 (F-141, Doc „V183 – Personen in der Projekt-Suche“, Option C, S1–S14)
describe('V183: alles im Projekt finden', () => {
  it('Person (S3/S5): eine Zeile mit ihren Projekten, Ziel nur im Projekt-Suchfeld (S4), „Alles von …“ dahinter (S12)', () => {
    const ws = cg();
    const hits = Ps.searchProjects(ws, 'Meier');
    const pn = hits.find((h) => h.kind === 'person');
    if (pn?.kind !== 'person') throw new Error('keine Person');
    expect(pn.person.name.includes('Meier')).toBe(true);
    expect(pn.projects.map((p) => p.id)).toContain(SAMPLE_PROJECT);
    expect(hits.indexOf(pn)).toBe(0);
    expect(Ps.targetOf(ws, pn)).toBeNull();
    expect(Ps.targetOf(ws, pn, SAMPLE_PROJECT)).toEqual({ project: SAMPLE_PROJECT, form: Ps.PERSONS_FORM, row: pn.person.id });
    const all = hits.find((h) => h.kind === 'allOf');
    expect(all).toMatchObject({ kind: 'allOf', person: { id: pn.person.id } });
    expect(all && all.kind === 'allOf' && all.count).toBeGreaterThan(0);
  });

  it('Stakeholder und Rolle als Formularzeile (S6/S7): Ziel ist das Formular an der Zeile, Portfolio als „auch in“', () => {
    const ws = cg();
    const sh = Ps.searchProjects(ws, 'Schornsteinfeger').find((h) => h.kind === 'row' && h.source === 'stakeholders');
    expect(sh).toMatchObject({ kind: 'row', form: 'stakeholders', rowId: 'cg-sx4' });
    if (sh?.kind !== 'row') throw new Error('kein Stakeholder');
    expect(sh.title).toContain('SH-EX 04');
    expect(sh.also.join(' ')).toContain('Portfolio');
    expect(Ps.targetOf(ws, sh)).toEqual({ project: SAMPLE_PROJECT, form: 'stakeholders', row: 'cg-sx4' });
    const role = Ps.searchProjects(ws, 'Projektleitung').find((h) => h.kind === 'row' && h.source === 'roles');
    expect(role).toMatchObject({ kind: 'row', form: 'roles', rowId: 'lead' });
  });

  it('Kurze Wörter nur am Wortanfang, längere auch mitten im Wort; höchstens ROWS_PER_PROJECT Zeilen je Projekt', () => {
    expect(Ps.hasWordStart(['ag'], 'Hr. Meier (GF, AG)')).toBe(true);
    expect(Ps.hasWordStart(['ag'], 'drei Tage')).toBe(false);
    expect(Ps.hasWordStart(['schornstein'], 'Hr. Klar (Bezirksschornsteinfeger)')).toBe(true);
    const ws = cg();
    expect(Ps.searchProjects(ws, 'die').filter((h) => h.kind === 'row').length).toBeLessThanOrEqual(Ps.ROWS_PER_PROJECT);
  });

  it('Marke „@<Name>“ (S12): nur Elemente der Person; Rückschritt hinter der Marke nimmt sie weg', () => {
    const ws = cg();
    const pn = ws.persons!.find((p) => p.name.includes('Meier'))!;
    const q = Ps.markOf(pn);
    expect(Ps.personMark(ws, q)).toMatchObject({ person: { id: pn.id }, rest: '' });
    expect(Ps.personMark(ws, 'Meier')).toBeNull();
    const hits = Ps.searchProjects(ws, q);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits.some((h) => h.kind === 'person' || h.kind === 'project' || h.kind === 'form')).toBe(false);
    expect(hits.find((h) => h.kind === 'row' && h.rowId === 'cg-sh1')).toBeTruthy();
    expect(Ps.dropMark(ws, q, q.length)).toBe('');
    expect(Ps.dropMark(ws, `${q}Ziel`, 3)).toBeNull();
    expect(Ps.dropMark(ws, 'Meier', 5)).toBeNull();
  });

  it('Zusatz einer Person (S13): offene Aufgaben und Abwesenheit', () => {
    const ws = cg();
    const lm = ws.persons!.find((p) => p.away?.length)!;
    const st = Ps.personState(ws, lm, lm.away![0].from);
    expect(st.awayTo).toBeTruthy();
    expect(typeof st.open).toBe('number');
  });
});
