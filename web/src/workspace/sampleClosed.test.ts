import { describe, expect, it } from 'vitest';
import * as W from './workspace';
import * as Sp from './sampleProject';
import * as Sm from './samples';
import * as Fk from './formKit';
import * as Rs from './ruleSet';
import { mtaOf, earnedValue } from './gpmCalc';
import type { Workspace } from './types';

/** V184 (F-244): ColorGentlemen als abgeschlossenes Projekt (Doc „V184 – ColorGentlemen als abgeschlossenes Projekt“). */
const pid = Sp.SAMPLE_PROJECT;
const sample = (): Workspace => Fk.ensureMatrices(Sp.addSampleProject(W.defaultWorkspace(), 5));
const proj = (ws: Workspace) => (ws.projects ?? []).find((p) => p.id === pid)!;
const mine = (ws: Workspace) => (ws.notes ?? []).filter((n) => n.project === pid);

describe('F-244 (V184): ColorGentlemen ist abgeschlossen', () => {
  const ws = sample();
  const p = proj(ws);
  it('Termine original aus dem Report, Zustand abgeschlossen, Basisplan vom 14.12.2020', () => {
    expect(p.state).toBe('done');
    expect([p.start, p.end]).toEqual(['2020-12-01', '2021-06-30']);
    expect(p.baseline?.at.slice(0, 10)).toBe('2020-12-14');
    expect(Object.keys(p.baseline!.tasks).length).toBeGreaterThan(30);
  });
  it('alle Vorgänge erledigt, jedes Arbeitspaket mit Ist-Werten, Beschreibung und Abschlussbericht', () => {
    const tasks = mine(ws).filter((n) => !n.type);
    expect(tasks.length).toBe(39);
    expect(tasks.every((n) => n.state === 'done')).toBe(true);
    const leaves = tasks.filter((n) => !n.milestone && !tasks.some((x) => x.parent === n.id));
    expect(leaves.length).toBe(24);
    expect(leaves.every((n) => !!n.wp?.goal && !!n.wp.activities)).toBe(true);
    expect(leaves.filter((n) => n.cost?.plan !== undefined).every((n) => n.cost?.actual !== undefined)).toBe(true);
    const finals = (p.wpReports ?? []).filter((r) => r.progress === 100);
    expect(new Set(finals.map((r) => r.wp)).size).toBe(24);
    expect((p.wpReports ?? []).find((r) => r.id === 'cg-wr1')!.date).toBe('2021-05-17'); // aus dem Report (Abb. 15)
    expect(tasks.flatMap((n) => n.accept ?? []).every((a) => a.ok)).toBe(true);
  });
  it('15 Statusberichte im 14-Tage-Takt; MTA zeigt die Prognose M3 vom Januar; EV am Ende = BAC', () => {
    expect(p.reports).toHaveLength(15);
    expect(p.reports!.at(-1)!.date).toBe('2021-06-30');
    expect(p.reports!.find((r) => r.date === '2021-01-25')!.ms!['cg-36']).toBe('2021-03-01');
    const m = mtaOf(ws, pid, '2026-11-29');
    expect(m.points[0].label).toBe('Basisplan');
    expect(m.rows.find((r) => r.id === 'cg-36')!.series).toContain('2021-03-01');
    const ev = earnedValue(ws, pid, '2026-11-29');
    expect(ev.total.ev).toBe(ev.total.bac);
  });
  it('Risiken, Änderungen und Beschaffungen mit Ausgang; Abschluss und Lessons Learned', () => {
    const n = (id: string) => mine(ws).find((x) => x.id === id)!;
    expect([n('cg-r1').risk!.state, n('cg-r2').risk!.state, n('cg-r3').risk!.state]).toEqual(['closed', 'closed', 'occurred']);
    expect(n('cg-r1').text).toContain('**Ausgang (30.06.2021):**');
    expect(n('cg-c2').change!.state).toBe('rejected');
    expect(mine(ws).filter((x) => x.type === 'procurement')).toHaveLength(5);
    expect(mine(ws).filter((x) => x.type === 'minutes')).toHaveLength(4);
    expect(p.close).toMatchObject({ date: '2021-06-30', acceptedBy: 'Hr. Meier (GF/AG)', archived: true });
    expect(p.lessons!.length).toBe(6);
  });
  it('jedes Formular des Katalogs hat Einträge', () => {
    // V214: Sprint-Formulare (12.2/12.3) gibt es nur bei agil/hybrid – das Beispiel ist klassisch
    const empty = Fk.templateOf(ws, ws.projects!.find((x) => x.id === pid)).forms.filter((f) => !Fk.rowsOf(ws, pid, f).length).map((f) => `${f.chapter} ${f.id}`);
    expect(empty).toEqual([]);
  });
  it('W3 archiviert die erledigten Vorgänge eines abgeschlossenen Projekts nicht', () => {
    const r = Rs.sweep(ws, Date.parse('2026-12-20T10:00:00Z'));
    expect(mine(r.ws).some((n) => n.state === 'archived')).toBe(false);
  });
});

describe('F-244 (V184, F10): alte Fassung wird einmal ersetzt', () => {
  it('geplantes ColorGentlemen (2026/27) → abgeschlossenes; das neue bleibt, wie es ist', () => {
    const shifted = Sp.addSampleProject(W.defaultWorkspace(), 5, { open: true });
    const old: Workspace = { ...shifted, projects: shifted.projects!.map((p) => (p.id === pid ? { ...p, start: '2026-12-01', end: '2027-06-30', state: 'planned' as const } : p)) };
    expect(Sm.isOldSample(old)).toBe(true);
    const up = Sm.upgradeSamples(old, 7);
    expect(proj(up).state).toBe('done');
    expect(proj(up).start).toBe('2020-12-01');
    expect(Sm.isOldSample(up)).toBe(false);
    expect(Sm.upgradeSamples(up, 8)).toBe(up);
    const none = W.defaultWorkspace();
    expect(Sm.upgradeSamples(none)).toBe(none);
  });
});
